import React, { useState, useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { ArrowLeft, MessageSquare, Phone, Check, CreditCard } from 'lucide-react'
import { supabase, createPix, type MimoOrder, type MimoDeliveryTracking } from '../lib/supabase'
import { formatCurrency, addMinutes, formatTime, maskPhone, generateFakeDeliveryPerson, generateDeliveryMessages } from '../lib/utils'
import HorizontalProgress from '../components/HorizontalProgress'
import PIXPayment from '../components/PIXPayment'
import DeliveryMap from '../components/DeliveryMap'
import ChatModal from '../components/ChatModal'
import PaymentApprovedEffect from '../components/PaymentApprovedEffect'

export default function TrackingPage() {
  const { orderId } = useParams<{ orderId: string }>()
  const [order, setOrder] = useState<MimoOrder | null>(null)
  const [tracking, setTracking] = useState<MimoDeliveryTracking | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deliveryPerson, setDeliveryPerson] = useState<any>(null)
  const [deliveryMessage, setDeliveryMessage] = useState('')
  const [currentDeliveryLat, setCurrentDeliveryLat] = useState<number | undefined>()
  const [currentDeliveryLng, setCurrentDeliveryLng] = useState<number | undefined>()
  
  // Estados para simulação fake
  const [searchingDelivery, setSearchingDelivery] = useState(false)
  const [nearbyDeliveries, setNearbyDeliveries] = useState(0)
  
  // Novos estados
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [showPaymentApproved, setShowPaymentApproved] = useState(false)
  const [lastStatus, setLastStatus] = useState<string>('')
  const pixRef = useRef<HTMLDivElement>(null)
  
  const currentTime = new Date()
  const estimatedDeliveryStart = addMinutes(currentTime, 25)
  const estimatedDeliveryEnd = addMinutes(currentTime, 45)
  
  useEffect(() => {
    if (orderId) {
      fetchOrder()
      
      // Setup Supabase Realtime para atualizações instantâneas
      const channel = supabase
        .channel('mimo_orders_changes')
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'mimo_orders',
            filter: `id=eq.${orderId}`
          },
          (payload) => {
            console.log('Realtime update received:', payload)
            if (payload.new) {
              setOrder(payload.new as MimoOrder)
            }
          }
        )
        .subscribe()
      
      return () => {
        supabase.removeChannel(channel)
      }
    }
  }, [orderId])
  
  // Detectar mudança de status para mostrar efeito
  useEffect(() => {
    if (order && lastStatus && lastStatus !== order.status) {
      if (order.status === 'payment_confirmed') {
        setShowPaymentApproved(true)
        // Esconder o efeito automaticamente após 5 segundos
        setTimeout(() => {
          setShowPaymentApproved(false)
        }, 5000)
      }
    }
    if (order) {
      setLastStatus(order.status)
    }
  }, [order?.status])
  
  // Simulação do movimento do entregador quando despachado
  useEffect(() => {
    if (order && (order.status === 'dispatched' || order.status === 'arriving') && deliveryPerson) {
      const interval = setInterval(() => {
        // Simular movimento entre origem e destino
        const originLat = -5.7945
        const originLng = -35.2110
        const destLat = -5.7833 // Endereço do cliente
        const destLng = -35.1997
        
        const progress = Math.random() * 0.7 + 0.1 // Entre 10% e 80% do caminho
        const currentLat = originLat + (destLat - originLat) * progress
        const currentLng = originLng + (destLng - originLng) * progress
        
        setCurrentDeliveryLat(currentLat)
        setCurrentDeliveryLng(currentLng)
      }, 5000)
      
      return () => clearInterval(interval)
    }
  }, [order?.status, deliveryPerson])
  
  const fetchOrder = async () => {
    try {
      setLoading(true)
      
      console.log('Buscando pedido com ID:', orderId)
      
      const { data: orderData, error: orderError } = await supabase
        .from('mimo_orders')
        .select('*')
        .eq('id', orderId)
        .single()
      
      console.log('Resultado da busca:', { orderData, orderError })
      
      if (orderError) {
        console.error('Erro na busca do pedido:', orderError)
        throw orderError
      }
      
      if (!orderData) {
        throw new Error('Pedido não encontrado no banco de dados')
      }
      
      setOrder(orderData)
      
      // Buscar dados de tracking se existirem
      const { data: trackingData } = await supabase
        .from('mimo_delivery_tracking')
        .select('*')
        .eq('order_id', orderId)
        .single()
      
      if (trackingData) {
        setTracking(trackingData)
        setDeliveryPerson({
          name: trackingData.delivery_person_name,
          vehicle: trackingData.delivery_vehicle,
          color: trackingData.delivery_vehicle_color,
          photo: trackingData.delivery_person_photo
        })
      }
      
      // Se o pedido foi confirmado mas não tem tracking, iniciar simulação
      if (orderData.status === 'payment_confirmed' && !trackingData) {
        startDeliverySimulation(orderData)
      }
      
    } catch (err) {
      console.error('Erro ao buscar pedido:', err)
      setError('Pedido não encontrado')
    } finally {
      setLoading(false)
    }
  }
  
  const startDeliverySimulation = async (orderData: MimoOrder) => {
    // Simular busca por entregador
    setSearchingDelivery(true)
    setNearbyDeliveries(Math.floor(Math.random() * 4) + 3) // 3-6 entregadores
    
    setTimeout(async () => {
      setSearchingDelivery(false)
      
      // Gerar entregador fake
      const fakeDeliveryPerson = generateFakeDeliveryPerson()
      const fakeMessage = generateDeliveryMessages()
      
      setDeliveryPerson(fakeDeliveryPerson)
      setDeliveryMessage(fakeMessage)
      
      // Salvar no banco
      const { error } = await supabase
        .from('mimo_delivery_tracking')
        .insert({
          order_id: orderData.id,
          delivery_person_name: fakeDeliveryPerson.name,
          delivery_person_photo: fakeDeliveryPerson.photo,
          delivery_vehicle: fakeDeliveryPerson.vehicle,
          delivery_vehicle_color: fakeDeliveryPerson.color,
          delivery_status: 'accepted',
          current_lat: -5.7945, // Começa na origem
          current_lng: -35.2110,
          estimated_arrival: addMinutes(new Date(), 30).toISOString()
        })
      
      if (!error) {
        // Adicionar mensagem do entregador
        await supabase
          .from('mimo_chat_messages')
          .insert({
            order_id: orderData.id,
            message: fakeMessage,
            sender: 'delivery'
          })
      }
    }, 3000) // 3 segundos procurando
  }
  
  const regeneratePIX = async () => {
    if (!order) return
    
    try {
      const pixData = await createPix({
        amountReais: order.total_amount,
        customer: {
          name: order.customer_name,
          document: order.customer_document,
          email: order.customer_email,
          phone: order.customer_phone
        },
        items: order.items
      })
      
      const { error } = await supabase
        .from('mimo_orders')
        .update({
          pix_emv: pixData.pix?.emv || '',
          pix_qr: pixData.pix?.qr || '',
          pix_hash: pixData.hash || '',
          updated_at: new Date().toISOString()
        })
        .eq('id', order.id)
      
      if (!error) {
        setOrder({
          ...order,
          pix_emv: pixData.pix?.emv || '',
          pix_qr: pixData.pix?.qr || '',
          pix_hash: pixData.hash || ''
        })
      }
    } catch (error) {
      console.error('Erro ao gerar novo PIX:', error)
    }
  }
  
  const openChat = () => {
    setIsChatOpen(true)
  }
  
  const callDelivery = () => {
    alert('Ligação não implementada (fake) - Esta função faria uma ligação real para o entregador')
  }
  
  const scrollToPIX = () => {
    pixRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600"></div>
      </div>
    )
  }
  
  if (error || !order) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Pedido não encontrado</h1>
          <p className="text-gray-600">Verifique se o link está correto.</p>
        </div>
      </div>
    )
  }
  
  const getStatusDisplay = () => {
    switch (order.status) {
      case 'awaiting_payment':
        return 'Aguardando pagamento para preparação'
      case 'payment_confirmed':
        return 'Pedido sendo preparado'
      case 'dispatched':
        return 'Saiu para entrega'
      case 'arriving':
        return 'O entregador está chegando'
      case 'delivered':
        return 'Pedido entregue'
      default:
        return 'Status desconhecido'
    }
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50">
      <div className="container mx-auto px-4 py-6 max-w-6xl">
        {/* Header */}
        <div className="bg-white rounded-xl p-6 shadow-lg mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors">
                <ArrowLeft className="w-6 h-6 text-gray-600" />
              </button>
              <div className="flex items-center gap-4">
                <img 
                  src="/images/logo_mimo_doce.png" 
                  alt="Mimo Doce" 
                  className="logo-large rounded-full object-cover shadow-lg"
                />
                <div>
                  <h1 className="text-3xl font-bold text-mimo-gradient">SEU PEDIDO</h1>
                  <p className="text-gray-600 text-lg">Mimo Doce - Natal/RN</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              {order.status === 'awaiting_payment' && (
                <button
                  onClick={scrollToPIX}
                  className="btn-primary text-lg shadow-lg hover:shadow-xl transition-all duration-300 flex items-center gap-2 animate-pulse"
                >
                  <CreditCard className="w-5 h-5" />
                  PAGAR AGORA
                </button>
              )}
              <img 
                src="/images/logo_mimo_express.png" 
                alt="Mimo Express" 
                className="logo-header object-contain shadow-lg"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            <div className="bg-gradient-to-br from-orange-100 to-yellow-100 rounded-xl p-4 border border-orange-200">
              <h3 className="font-bold text-orange-700 mb-1">Status do pedido:</h3>
              <p className="text-orange-600 font-bold text-lg">{getStatusDisplay()}</p>
            </div>
            <div className="bg-gradient-to-br from-blue-100 to-cyan-100 rounded-xl p-4 border border-blue-200">
              <h3 className="font-bold text-blue-700 mb-1">Forma de pagamento:</h3>
              <p className="text-blue-600 font-bold text-lg flex items-center gap-2">
                PIX - QR CODE
                <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
              </p>
            </div>
            <div className="bg-gradient-to-br from-purple-100 to-pink-100 rounded-xl p-4 border border-purple-200">
              <h3 className="font-bold text-purple-700 mb-1">PREVISÃO DE ENTREGA:</h3>
              <p className="text-purple-600 font-bold text-lg">
                {formatTime(estimatedDeliveryStart)} - {formatTime(estimatedDeliveryEnd)}
              </p>
            </div>
          </div>
        </div>
        
        {/* Informações do Entregador - sempre no topo quando disponível */}
        {deliveryPerson && (
          <div className="bg-white rounded-xl p-6 shadow-lg mb-4 border border-pink-100">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <span className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></span>
              Seu entregador
            </h3>
            <div className="flex items-center gap-4 mb-4">
              <img 
                src={deliveryPerson.photo}
                alt={deliveryPerson.name}
                className="w-16 h-16 rounded-full object-cover border-3 border-pink-200 shadow-lg"
              />
              <div className="flex-1">
                <h4 className="font-bold text-lg text-gray-800">{deliveryPerson.name}</h4>
                <p className="text-gray-600">{deliveryPerson.vehicle} {deliveryPerson.color}</p>
                <div className="flex items-center gap-2 mt-1">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-sm text-green-600 font-medium">Online</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={openChat}
                  className="bg-gradient-to-r from-blue-500 to-cyan-600 text-white py-2 px-4 rounded-lg hover:from-blue-600 hover:to-cyan-700 transition-all font-medium flex items-center gap-2 shadow-lg text-sm"
                >
                  <MessageSquare size={16} />
                  Chat
                </button>
                <button
                  onClick={callDelivery}
                  className="bg-gradient-to-r from-green-500 to-emerald-600 text-white py-2 px-4 rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all font-medium flex items-center gap-2 shadow-lg text-sm"
                >
                  <Phone size={16} />
                  Ligar
                </button>
              </div>
            </div>
            
            {deliveryMessage && (
              <div className="bg-blue-50 rounded-lg p-3 border border-blue-100">
                <p className="text-blue-700 text-sm italic">"{deliveryMessage}"</p>
              </div>
            )}
          </div>
        )}
        
        {/* Progress - mais compacto */}
        <HorizontalProgress currentStatus={order.status} />
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
          {/* Coluna Esquerda */}
          <div className="space-y-4">
            {/* PIX Payment - posicionado mais acima */}
            {order.status === 'awaiting_payment' && (
              <div ref={pixRef}>
                <PIXPayment
                  pixEmv={order.pix_emv || ''}
                  pixQr={order.pix_qr}
                  orderNumber={order.order_number}
                  amount={order.total_amount}
                  onExpired={regeneratePIX}
                />
              </div>
            )}
            
            {/* Payment Approved */}
            {order.status !== 'awaiting_payment' && (
              <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6 shadow-lg border border-green-200">
                <div className="text-center space-y-4">
                  <div className="w-20 h-20 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center mx-auto shadow-lg">
                    <Check className="w-10 h-10 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-green-600">Pagamento aprovado</h3>
                  <p className="text-gray-700 text-lg leading-relaxed">
                    Seu pedido será preparado e em breve chegará até você. 
                    Agradecemos pela preferência e aproveite seu mimo! 
                    Não esqueça de nos seguir no instagram @mimo_docebr
                  </p>
                  <div className="flex items-center justify-center gap-6">
                    <img 
                      src="/images/mimo_pay.png" 
                      alt="Mimo Pay" 
                      className="h-12 object-contain"
                    />
                    <img 
                      src="/images/mimozinho.png" 
                      alt="Mimozinho" 
                      className="h-16 object-contain"
                    />
                  </div>
                </div>
              </div>
            )}
            
            {/* Dados do Pedido */}
            <div className="bg-white rounded-xl p-6 shadow-lg">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Dados do pedido</h3>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Nome:</p>
                    <p className="font-medium">{order.customer_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Telefone:</p>
                    <p className="font-medium">{maskPhone(order.customer_phone)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Email:</p>
                    <p className="font-medium">{order.customer_email}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Documento:</p>
                    <p className="font-medium">{order.customer_document}</p>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Endereço de entrega:</p>
                  <p className="font-medium">{order.delivery_address}</p>
                </div>
                <div className="border-t pt-4">
                  <h4 className="font-medium text-gray-800 mb-2">Itens:</h4>
                  {order.items.map((item, index) => (
                    <div key={index} className="flex justify-between items-center">
                      <span>{item.quantity} x - {item.title}</span>
                      <span className="font-medium">{formatCurrency(item.priceReais * item.quantity)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between items-center font-bold text-lg mt-2 pt-2 border-t">
                    <span>Total:</span>
                    <span className="text-green-600">{formatCurrency(order.total_amount)}</span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Busca por Entregador apenas quando payment_confirmed e sem entregador ainda */}
            {order.status === 'payment_confirmed' && !deliveryPerson && (
              <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-4 border border-blue-200">
                {searchingDelivery ? (
                  <div className="text-center space-y-3">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="text-blue-700 font-bold text-lg">
                      Estamos procurando um entregador, temos {nearbyDeliveries} por perto
                    </p>
                    <div className="flex justify-center space-x-1">
                      {[...Array(nearbyDeliveries)].map((_, i) => (
                        <div key={i} className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" style={{ animationDelay: `${i * 0.2}s` }}></div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center">
                    <p className="text-blue-700 font-bold">
                      Processando solicitação de entrega...
                    </p>
                  </div>
                )}
              </div>
            )}
            
            {/* Código de Entrega */}
            <div className="bg-gradient-to-br from-pink-50 to-purple-50 rounded-xl p-6 shadow-lg border border-pink-200">
              <h3 className="text-xl font-bold text-gray-800 mb-6 text-center">
                Este é o seu código de entrega
              </h3>
              <div className="text-center">
                <div className="inline-block bg-gradient-to-r from-pink-400 to-purple-500 rounded-2xl p-8 shadow-xl">
                  <span className="text-5xl font-black text-white tracking-wider">{order.delivery_code}</span>
                </div>
                <p className="text-sm text-gray-600 mt-4">
                  Informe este código ao entregador
                </p>
              </div>
            </div>
          </div>
          
          {/* Coluna Direita - Mapa */}
          <div>
            <DeliveryMap
              deliveryAddress={order.delivery_address}
              deliveryLat={currentDeliveryLat}
              deliveryLng={currentDeliveryLng}
              currentLat={currentDeliveryLat}
              currentLng={currentDeliveryLng}
              deliveryStatus={order.status}
            />
          </div>
        </div>
        
        {/* Chat Modal */}
        {deliveryPerson && (
          <ChatModal
            isOpen={isChatOpen}
            onClose={() => setIsChatOpen(false)}
            orderId={order.id}
            deliveryPersonName={deliveryPerson.name}
            deliveryPersonPhoto={deliveryPerson.photo}
          />
        )}
        
        {/* Efeito de Pagamento Aprovado */}
        <PaymentApprovedEffect
          isVisible={showPaymentApproved}
          onHide={() => setShowPaymentApproved(false)}
        />
      </div>
    </div>
  )
}