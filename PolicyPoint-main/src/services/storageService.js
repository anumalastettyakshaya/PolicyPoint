import { supabase } from '../lib/supabaseClient.js';

const BUCKET = 'policy-documents-private';
const ALLOWED_MIME_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];
const MAX_FILE_BYTES = 5 * 1024 * 1024;

export const storageService = {
  validateFile(file) {
    if (!file) throw new Error('No document provided.');
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      throw new Error('Unsupported file type. Only PDF, PNG, and JPG sample policy documents are allowed.');
    }
    if (file.size > MAX_FILE_BYTES) {
      throw new Error('File exceeds the 5 MB size limit.');
    }
  },

  async uploadPrivatePolicyDocument(userId, file) {
    if (!userId) throw new Error('Authenticated user ID required for private storage.');
    if (!supabase) throw new Error('Supabase client is not configured.');
    this.validateFile(file);

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${userId}/${Date.now()}_${safeName}`;

    const { error: uploadErr } = await supabase.storage
      .from(BUCKET)
      .upload(storagePath, file, { contentType: file.type, upsert: false });

    if (uploadErr) throw uploadErr;

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const { data: metaRow, error: metaErr } = await supabase
      .from('claims_document_records')
      .insert({
        user_id: userId,
        storage_bucket: BUCKET,
        storage_path: storagePath,
        original_filename: file.name,
        mime_type: file.type,
        file_size_bytes: file.size,
        user_saved_consent: false,
        expires_at: expiresAt,
      })
      .select()
      .single();

    if (metaErr) throw metaErr;
    return metaRow;
  },

  async saveDocumentRecordConsent(userId, recordId, reportSummary) {
    if (!supabase) throw new Error('Supabase client is not configured.');
    const { data, error } = await supabase
      .from('claims_document_records')
      .update({ user_saved_consent: true, report_summary: reportSummary, expires_at: null })
      .eq('id', recordId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async deletePrivateDocument(userId, recordId, storagePath) {
    if (!supabase) throw new Error('Supabase client is not configured.');
    if (storagePath) {
      await supabase.storage.from(BUCKET).remove([storagePath]);
    }
    const { error } = await supabase
      .from('claims_document_records')
      .delete()
      .eq('id', recordId)
      .eq('user_id', userId);

    if (error) throw error;
    return { deleted: true, recordId };
  },
};
