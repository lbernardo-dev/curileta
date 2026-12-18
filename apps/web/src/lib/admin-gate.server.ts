import 'server-only';

import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { createSupabaseAdminClient } from '@/lib/supabase/server';

export interface AdminGateStatus {
  gateEnabled: boolean;
  hasCode: boolean;
  updatedAt: string | null;
  available: boolean;
}

function getMasterKey(): Buffer {
  const raw =
    process.env.ADMIN_GATE_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.CRON_SECRET?.trim();
  if (!raw) {
    throw new Error('Falta ADMIN_GATE_SECRET para operar la Puerta Secreta.');
  }
  return createHash('sha256').update(raw).digest();
}

function hashCode(code: string): string {
  return createHash('sha256').update(code.trim()).digest('hex');
}

function encryptCode(plain: string): string {
  const key = getMasterKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptCode(packed: string): string {
  const parts = packed.split(':');
  if (parts.length !== 3) return '';
  try {
    const key = getMasterKey();
    const iv = Buffer.from(parts[0], 'hex');
    const tag = Buffer.from(parts[1], 'hex');
    const ciphertext = Buffer.from(parts[2], 'hex');
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
  } catch {
    return '';
  }
}

export function generateGateCode(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = randomBytes(14);
  let out = 'curileta-';
  for (let i = 0; i < bytes.length; i += 1) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

export async function getAdminGateStatus(): Promise<AdminGateStatus> {
  try {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from('admin_security_settings')
      .select('gate_enabled, code_hash, updated_at')
      .eq('setting_key', 'primary')
      .maybeSingle();

    if (error) {
      return { gateEnabled: false, hasCode: false, updatedAt: null, available: false };
    }

    return {
      gateEnabled: Boolean(data?.gate_enabled),
      hasCode: Boolean(data?.code_hash || process.env.ADMIN_GATE_CODE?.trim()),
      updatedAt: data?.updated_at || null,
      available: true,
    };
  } catch {
    return { gateEnabled: false, hasCode: false, updatedAt: null, available: false };
  }
}

export async function revealAdminGateCode(): Promise<string> {
  const envCode = process.env.ADMIN_GATE_CODE?.trim();
  const supabase = createSupabaseAdminClient();
  const { data } = await supabase
    .from('admin_security_settings')
    .select('code_encrypted')
    .eq('setting_key', 'primary')
    .maybeSingle();

  if (data?.code_encrypted) {
    const decrypted = decryptCode(data.code_encrypted);
    if (decrypted) return decrypted;
  }
  return envCode || '';
}

export async function saveAdminGateSettings(options: {
  gateEnabled: boolean;
  newCode?: string;
  updatedBy: string;
}): Promise<AdminGateStatus & { plainCode?: string }> {
  const supabase = createSupabaseAdminClient();
  const { data: existing } = await supabase
    .from('admin_security_settings')
    .select('code_hash, code_encrypted')
    .eq('setting_key', 'primary')
    .maybeSingle();

  let codeHash = existing?.code_hash || '';
  let codeEncrypted = existing?.code_encrypted || '';
  let plainCode: string | undefined;

  if (options.newCode !== undefined) {
    const cleaned = options.newCode.trim();
    if (!/^[a-zA-Z0-9_-]{8,64}$/.test(cleaned)) {
      throw new Error('El código debe tener entre 8 y 64 caracteres (letras, números, guion o guion bajo).');
    }
    codeHash = hashCode(cleaned);
    codeEncrypted = encryptCode(cleaned);
    plainCode = cleaned;
  } else if (options.gateEnabled && !codeHash && !process.env.ADMIN_GATE_CODE?.trim()) {
    const generated = generateGateCode();
    codeHash = hashCode(generated);
    codeEncrypted = encryptCode(generated);
    plainCode = generated;
  }

  const nowIso = new Date().toISOString();
  const { error } = await supabase.from('admin_security_settings').upsert(
    {
      setting_key: 'primary',
      gate_enabled: options.gateEnabled,
      code_hash: codeHash,
      code_encrypted: codeEncrypted,
      updated_by: options.updatedBy,
      updated_at: nowIso,
    },
    { onConflict: 'setting_key' },
  );

  if (error) {
    throw new Error(`No se pudo guardar la puerta secreta: ${error.message}`);
  }

  return {
    gateEnabled: options.gateEnabled,
    hasCode: Boolean(codeHash || process.env.ADMIN_GATE_CODE?.trim()),
    updatedAt: nowIso,
    available: true,
    ...(plainCode ? { plainCode } : {}),
  };
}

export async function verifyAdminGateCode(candidate: string): Promise<boolean> {
  const cleaned = candidate.trim();
  if (!cleaned || cleaned.length > 128) return false;

  const envCode = process.env.ADMIN_GATE_CODE?.trim();
  if (envCode) {
    const a = Buffer.from(hashCode(cleaned), 'hex');
    const b = Buffer.from(hashCode(envCode), 'hex');
    if (a.length === b.length && timingSafeEqual(a, b)) return true;
  }

  try {
    const supabase = createSupabaseAdminClient();
    const { data } = await supabase
      .from('admin_security_settings')
      .select('code_hash')
      .eq('setting_key', 'primary')
      .maybeSingle();

    if (!data?.code_hash) return false;
    const a = Buffer.from(hashCode(cleaned), 'hex');
    const b = Buffer.from(data.code_hash, 'hex');
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
