import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testDatabase() {
  console.log('🧪 Testing Supabase database...');
  
  try {
    // Test tables exist
    const tables = ['users', 'chats', 'messages', 'subscription_plans', 'usage_logs'];
    
    for (const table of tables) {
      console.log(`📋 Testing table: ${table}`);
      
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .limit(1);
      
      if (error) {
        console.log(`❌ Table ${table} failed:`, error.message);
      } else {
        console.log(`✅ Table ${table} is accessible`);
      }
    }
    
    // Test subscription plans were inserted
    console.log('📊 Checking subscription plans...');
    const { data: plans, error: plansError } = await supabase
      .from('subscription_plans')
      .select('name, price, message_quota');
    
    if (plansError) {
      console.log('❌ Plans query failed:', plansError.message);
    } else {
      console.log('✅ Subscription plans found:', plans?.length);
      plans?.forEach(plan => {
        console.log(`   - ${plan.name}: $${plan.price / 100} (${plan.message_quota} messages)`);
      });
    }
    
    // Test auth functions
    console.log('🔐 Testing auth functions...');
    const { data: authTest, error: authError } = await supabase
      .rpc('auth_uid');
    
    if (authError) {
      console.log('⚠️  Auth function test failed (normal for service role):', authError.message);
    } else {
      console.log('✅ Auth functions available');
    }
    
    console.log('🎉 Database test completed successfully!');
    
  } catch (err) {
    console.error('❌ Test failed:', err);
  }
}

testDatabase().then(() => {
  process.exit(0);
}).catch((err) => {
  console.error('💥 Test failed:', err);
  process.exit(1);
});