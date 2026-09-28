import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const admin = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

const { data: objects, error: listErr } = await admin.storage
    .from('timetable-images')
    .list();
console.log('list error:', listErr, 'objects:', objects);

const target = 'c83da7f8-1862-4697-99bf-e0c8ac0b95e4/5b06124-0628-f4a9-b4b3-1bc5';
const { error: rmErr } = await admin.storage.from('timetable-images').remove([target]);
console.log('remove error:', rmErr);

const { error: bucketErr } = await admin.storage.deleteBucket('timetable-images');
console.log('bucket delete error:', bucketErr);