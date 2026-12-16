INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'policy-documents-private',
    'policy-documents-private',
    FALSE,
    5242880,
    ARRAY['application/pdf', 'image/png', 'image/jpeg']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users upload own policy docs"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'policy-documents-private'
    AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users read own policy docs"
ON storage.objects FOR SELECT TO authenticated
USING (
    bucket_id = 'policy-documents-private'
    AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users delete own policy docs"
ON storage.objects FOR DELETE TO authenticated
USING (
    bucket_id = 'policy-documents-private'
    AND (storage.foldername(name))[1] = auth.uid()::text
);
