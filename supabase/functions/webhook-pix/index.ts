Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
    'Access-Control-Max-Age': '86400',
    'Access-Control-Allow-Credentials': 'false'
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const body = await req.json().catch(() => ({}));
    
    // Log do webhook recebido
    console.log('PIX Webhook received:', JSON.stringify(body, null, 2));
    
    // Para teste manual - permitir atualização forçada de status
    if (body.action === 'simulate_payment' && body.hash) {
      const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
      const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
      const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
      const supabase = createClient(supabaseUrl, supabaseKey);
      
      // Buscar pedido pelo hash
      const { data: orders, error: fetchError } = await supabase
        .from('mimo_orders')
        .select('*')
        .eq('pix_hash', body.hash)
        .limit(1);
      
      if (fetchError) {
        console.error('Error fetching order:', fetchError);
        return Response.json({ error: 'Database error' }, { status: 500, headers: corsHeaders });
      }
      
      if (orders && orders.length > 0) {
        const order = orders[0];
        
        // Atualizar para pagamento confirmado
        const { error: updateError } = await supabase
          .from('mimo_orders')
          .update({ 
            status: 'payment_confirmed',
            updated_at: new Date().toISOString()
          })
          .eq('id', order.id);
        
        if (updateError) {
          console.error('Error updating order:', updateError);
          return Response.json({ error: 'Update error' }, { status: 500, headers: corsHeaders });
        }
        
        console.log(`Order ${order.id} status updated to payment_confirmed`);
        
        // Progresso automático simulado
        setTimeout(async () => {
          await supabase
            .from('mimo_orders')
            .update({ 
              status: 'preparing',
              updated_at: new Date().toISOString()
            })
            .eq('id', order.id);
          console.log(`Order ${order.id} status updated to preparing`);
        }, 10000); // 10 segundos depois -> preparando
        
        setTimeout(async () => {
          await supabase
            .from('mimo_orders')
            .update({ 
              status: 'dispatched',
              updated_at: new Date().toISOString()
            })
            .eq('id', order.id);
          console.log(`Order ${order.id} status updated to dispatched`);
        }, 30000); // 30 segundos depois -> despachado
        
        setTimeout(async () => {
          await supabase
            .from('mimo_orders')
            .update({ 
              status: 'arriving',
              updated_at: new Date().toISOString()
            })
            .eq('id', order.id);
          console.log(`Order ${order.id} status updated to arriving`);
        }, 60000); // 1 minuto depois -> chegando
        
        return Response.json({ 
          success: true, 
          message: 'Payment simulation started',
          order_id: order.id,
          new_status: 'payment_confirmed'
        }, { headers: corsHeaders });
      } else {
        return Response.json({ 
          error: 'Order not found',
          hash: body.hash
        }, { status: 404, headers: corsHeaders });
      }
    }
    
    // Webhooks da API Goat Pay (formatos possíveis)
    const isGoatPayWebhook = body.event || body.type || body.status === 'paid' || body.status === 'approved';
    
    if (isGoatPayWebhook) {
      const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
      const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
      const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
      const supabase = createClient(supabaseUrl, supabaseKey);
      
      // Identificar hash/ID da transação
      const transactionId = body.id || body.transaction_id || body.hash || body.data?.id;
      
      if (transactionId && (body.status === 'paid' || body.status === 'approved' || body.event === 'payment.success')) {
        // Buscar pedido pelo hash PIX
        const { data: orders, error: fetchError } = await supabase
          .from('mimo_orders')
          .select('*')
          .eq('pix_hash', transactionId)
          .limit(1);
        
        if (fetchError) {
          console.error('Error fetching order for webhook:', fetchError);
          return Response.json({ error: 'Database error' }, { status: 500, headers: corsHeaders });
        }
        
        if (orders && orders.length > 0) {
          const order = orders[0];
          
          // Atualizar status para pagamento confirmado
          const { error: updateError } = await supabase
            .from('mimo_orders')
            .update({ 
              status: 'payment_confirmed',
              updated_at: new Date().toISOString()
            })
            .eq('id', order.id);
          
          if (updateError) {
            console.error('Error updating order via webhook:', updateError);
            return Response.json({ error: 'Update error' }, { status: 500, headers: corsHeaders });
          }
          
          console.log(`Order ${order.id} payment confirmed via Goat Pay webhook`);
          
          return Response.json({ 
            success: true, 
            message: 'Payment confirmed via webhook',
            order_id: order.id,
            transaction_id: transactionId
          }, { headers: corsHeaders });
        } else {
          console.log('Order not found for webhook transaction:', transactionId);
          return Response.json({ 
            error: 'Order not found',
            transaction_id: transactionId
          }, { status: 404, headers: corsHeaders });
        }
      }
    }
    
    // Verificar se é notificação de pagamento aprovado (API real)
    if (body.status === 'paid' || body.status === 'approved' || body.event === 'payment.approved') {
      const externalId = body.external_id || body.reference_id;
      
      if (externalId && externalId.startsWith('mimo_')) {
        const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
        const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
        const supabase = createClient(supabaseUrl, supabaseKey);
        
        // Buscar o pedido pelo external_id ou hash
        const { data: orders, error: fetchError } = await supabase
          .from('mimo_orders')
          .select('*')
          .eq('pix_hash', body.hash || body.id)
          .limit(1);
        
        if (fetchError) {
          console.error('Error fetching order:', fetchError);
          return Response.json({ error: 'Database error' }, { status: 500, headers: corsHeaders });
        }
        
        if (orders && orders.length > 0) {
          const order = orders[0];
          
          const { error: updateError } = await supabase
            .from('mimo_orders')
            .update({ 
              status: 'payment_confirmed',
              updated_at: new Date().toISOString()
            })
            .eq('id', order.id);
          
          if (updateError) {
            console.error('Error updating order:', updateError);
            return Response.json({ error: 'Update error' }, { status: 500, headers: corsHeaders });
          }
          
          console.log(`Order ${order.id} status updated to payment_confirmed`);
          
          return Response.json({ 
            success: true, 
            message: 'Order status updated successfully',
            order_id: order.id,
            new_status: 'payment_confirmed'
          }, { headers: corsHeaders });
        }
      }
    }
    
    // Para outros tipos de webhook, apenas retornar sucesso
    return Response.json({ 
      success: true, 
      message: 'Webhook received',
      data: body 
    }, { headers: corsHeaders });
    
  } catch (error) {
    console.error('Webhook error:', error);
    return Response.json(
      { error: String(error) }, 
      { status: 500, headers: corsHeaders }
    );
  }
});