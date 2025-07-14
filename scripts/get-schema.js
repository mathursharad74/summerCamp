const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://lgaftwnuncporxidqopl.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxnYWZ0d251bmNwb3J4aWRxb3BsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDQwMzQyODEsImV4cCI6MjA1OTYxMDI4MX0.mwdIrOFv512VAT5PYLqX7ymhBdPaTlLdIB1zBhcfFHg';

async function getSchema() {
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  try {
    // Get table definitions
    const { data: tables, error: tablesError } = await supabase
      .from('information_schema.tables')
      .select('*')
      .eq('table_schema', 'public');

    if (tablesError) {
      console.error('Error fetching tables:', tablesError);
      return;
    }

    console.log('Tables in public schema:', tables.map(t => t.table_name));

    // Get column information for each table
    for (const table of tables) {
      const { data: columns, error: columnsError } = await supabase
        .from('information_schema.columns')
        .select('column_name, data_type, is_nullable, column_default')
        .eq('table_schema', 'public')
        .eq('table_name', table.table_name);

      if (columnsError) {
        console.error(`Error fetching columns for ${table.table_name}:`, columnsError);
        continue;
      }

      console.log(`\nColumns for ${table.table_name}:`, columns);
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

getSchema(); 