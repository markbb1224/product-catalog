import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseKey);

// Upload image to Supabase Storage
export async function uploadImage(file) {
  const ext = file.name.split('.').pop();
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const { data, error } = await supabase.storage
    .from('product-images')
    .upload(fileName, file);
  if (error) throw error;
  const { data: urlData } = supabase.storage
    .from('product-images')
    .getPublicUrl(fileName);
  return urlData.publicUrl;
}

// Delete image from storage
export async function deleteImage(url) {
  if (!url) return;
  const parts = url.split('/product-images/');
  if (parts.length < 2) return;
  await supabase.storage.from('product-images').remove([parts[1]]);
}
