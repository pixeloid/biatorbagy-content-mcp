/**
 * Test script for MCP tools
 * Usage: npx ts-node test-tools.ts
 */

import { createClient } from '@supabase/supabase-js';

// Use the anon key for testing (read-only operations)
const SUPABASE_URL = 'https://senkobufvaqixaoqltmh.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNlbmtvYnVmdmFxaXhhb3FsdG1oIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQ5MTQ5MjUsImV4cCI6MjA3MDQ5MDkyNX0.Pdoq4G_lQ33jWaH014YXE2wWElCKZ9v_rb7Qgo5J8Yg';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function testListArticles() {
  console.log('Testing list_articles...\n');

  const { data, error, count } = await supabase
    .from('content')
    .select(`
      id,
      title,
      slug,
      excerpt,
      content_type,
      status,
      date_published,
      event_start_datetime,
      homepage_featured,
      created_at,
      updated_at,
      authors (
        id,
        name
      )
    `, { count: 'exact' })
    .is('deleted_at', null)
    .in('content_type', ['news', 'event'])
    .order('created_at', { ascending: false })
    .limit(10);

  if (error) {
    console.error('Error:', error.message);
    return;
  }

  console.log(`Found ${count} articles total, showing ${data?.length}:\n`);

  data?.forEach((article: any, i: number) => {
    console.log(`${i + 1}. [${article.content_type.toUpperCase()}] ${article.title}`);
    console.log(`   ID: ${article.id}`);
    console.log(`   Status: ${article.status}`);
    console.log(`   Author: ${article.authors?.name || 'N/A'}`);
    console.log(`   Created: ${new Date(article.created_at).toLocaleDateString('hu-HU')}`);
    console.log('');
  });
}

async function testListAuthors() {
  console.log('Testing list_authors...\n');

  const { data, error } = await supabase
    .from('authors')
    .select('*')
    .order('name')
    .limit(10);

  if (error) {
    console.error('Error:', error.message);
    return;
  }

  console.log(`Found ${data?.length} authors:\n`);
  data?.forEach((author: any) => {
    console.log(`- ${author.name} (${author.id})`);
  });
  console.log('');
}

async function testListCategories() {
  console.log('Testing list_categories...\n');

  const { data: categories, error: catError } = await supabase
    .from('categories')
    .select('*')
    .order('name');

  if (catError) {
    console.error('Categories error:', catError.message);
  } else {
    console.log(`Found ${categories?.length} categories:`);
    categories?.forEach((cat: any) => {
      console.log(`- ${cat.name} (${cat.id})`);
    });
  }

  console.log('');

  const { data: locations, error: locError } = await supabase
    .from('locations')
    .select('*')
    .order('name');

  if (locError) {
    console.error('Locations error:', locError.message);
  } else {
    console.log(`Found ${locations?.length} locations:`);
    locations?.forEach((loc: any) => {
      console.log(`- ${loc.name} (${loc.id})`);
    });
  }
  console.log('');
}

async function testHomepageStatus() {
  console.log('Testing get_homepage_status...\n');

  const { data, error } = await supabase
    .from('content')
    .select(`
      id,
      title,
      content_type,
      homepage_rank,
      updated_at
    `)
    .eq('homepage_featured', true)
    .is('deleted_at', null)
    .order('homepage_rank', { ascending: true });

  if (error) {
    console.error('Error:', error.message);
    return;
  }

  const positions = [
    { pos: 1, name: 'Hero' },
    { pos: 2, name: 'Secondary Hero' },
    { pos: 3, name: 'Featured 1' },
    { pos: 4, name: 'Featured 2' },
    { pos: 5, name: 'Featured 3' },
    { pos: 6, name: 'Featured 4' },
    { pos: 7, name: 'Large Square' },
  ];

  console.log('Homepage positions:');
  positions.forEach(({ pos, name }) => {
    const content = data?.find((c: any) => c.homepage_rank === pos);
    if (content) {
      console.log(`  ${pos}. ${name}: "${content.title}" (${content.content_type})`);
    } else {
      console.log(`  ${pos}. ${name}: [SZABAD]`);
    }
  });
  console.log('');
}

async function main() {
  console.log('='.repeat(60));
  console.log('BiatorbágyOn Content MCP - Tool Tests');
  console.log('='.repeat(60));
  console.log('');

  await testListArticles();
  await testListAuthors();
  await testListCategories();
  await testHomepageStatus();

  console.log('='.repeat(60));
  console.log('Tests completed!');
  console.log('='.repeat(60));
}

main().catch(console.error);
