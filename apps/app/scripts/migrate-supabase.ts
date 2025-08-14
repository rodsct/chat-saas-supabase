import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function migrateDatabase() {
  console.log('🚀 Starting Supabase migration...');
  
  try {
    // Read the schema file
    const schemaPath = path.join(process.cwd(), '../../packages/supabase/schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf-8');
    
    console.log('📄 Schema loaded from:', schemaPath);
    
    // Execute the schema
    const { data, error } = await supabase.rpc('exec_sql', { sql: schema });
    
    if (error) {
      // Try alternative approach - split by statements
      console.log('⚠️  RPC failed, trying direct execution...');
      
      const statements = schema
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0 && !s.startsWith('--'));
      
      for (const statement of statements) {
        console.log('📝 Executing:', statement.substring(0, 50) + '...');
        
        const { error: stmtError } = await supabase.rpc('exec_sql', { sql: statement });
        
        if (stmtError) {
          console.log('❌ Statement failed:', stmtError.message);
          console.log('📝 Statement was:', statement);
        } else {
          console.log('✅ Statement executed successfully');
        }
      }
    } else {
      console.log('✅ Schema executed successfully!');
    }
    
    // Test the connection
    console.log('🧪 Testing database connection...');
    const { data: testData, error: testError } = await supabase
      .from('users')
      .select('count(*)')
      .limit(1);
    
    if (testError) {
      console.log('❌ Test query failed:', testError.message);
    } else {
      console.log('✅ Database is ready and accessible!');
    }
    
  } catch (err) {
    console.error('❌ Migration failed:', err);
  }
}

migrateDatabase().then(() => {
  console.log('🎉 Migration completed!');
  process.exit(0);
}).catch((err) => {
  console.error('💥 Migration failed:', err);
  process.exit(1);
});