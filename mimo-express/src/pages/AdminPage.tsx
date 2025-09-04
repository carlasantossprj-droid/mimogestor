import React, { useState } from 'react'
import { ArrowLeft, Heart, Plus, Copy, Check, List } from 'lucide-react'
import { supabase, createPix, type OrderItem, type MimoOrder } from '../lib/supabase'
import { generateDeliveryCode, generateOrderNumber, calculateCashback, formatCurrency } from '../lib/utils'
import { v4 as uuidv4 } from 'uuid'
import { Link } from 'react-router-dom'

interface CustomerData {
  name: string
  email: string
  phone: string
  document: string
}

interface AddressData {
  cep: string
  street: string
  number: string
  complement: string
  neighborhood: string
  city: string
  state: string
}

export default function AdminPage() {
  const [customer, setCustomer] = useState<CustomerData>({
    name: '',
    email: '',
    phone: '',
    document: ''
  })
  
  const [address, setAddress] = useState<AddressData>({
    cep: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: ''
  })
  
  const [items, setItems] = useState<OrderItem[]>([{
    title: '',
    priceReais: 0,
    quantity: 1
  }])
  
  const [isProcessing, setIsProcessing] = useState(false)
  const [processStep, setProcessStep] = useState(0)
  const [createdOrder, setCreatedOrder] = useState<MimoOrder | null>(null)
  const [trackingLink, setTrackingLink] = useState('')
  const [copiedLink, setCopiedLink] = useState(false)
  
  // Cálculos
  const subtotal = items.reduce((sum, item) => sum + (item.priceReais * item.quantity), 0)
  const cashback = calculateCashback(subtotal)
  const total = subtotal
  
  const handleCEPSearch = async () => {
    if (address.cep.length === 8) {
      try {
        const response = await fetch(`https://viacep.com.br/ws/${address.cep}/json/`)
        const data = await response.json()
        
        if (!data.erro) {
          setAddress(prev => ({
            ...prev,
            street: data.logradouro || '',
            neighborhood: data.bairro || '',
            city: data.localidade || '',
            state: data.uf || ''
          }))
        }
      } catch (error) {
        console.error('Erro ao buscar CEP:', error)
      }
    }
  }
  
  const addItem = () => {
    setItems([...items, { title: '', priceReais: 0, quantity: 1 }])
  }
  
  const updateItem = (index: number, field: keyof OrderItem, value: any) => {
    const newItems = [...items]
    newItems[index] = { ...newItems[index], [field]: value }
    setItems(newItems)
  }
  
  const copyLink = async () => {
    if (createdOrder?.id) {
      const fullLink = `${window.location.origin}/rastreamento/${createdOrder.id}`
      await navigator.clipboard.writeText(fullLink)
      console.log('Link copiado:', fullLink)
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2000)
    }
  }
  
  const createOrder = async () => {
    setIsProcessing(true)
    
    try {
      // Passo 1: Extraindo dados
      setProcessStep(1)
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      const orderNumber = generateOrderNumber()
      const deliveryCode = generateDeliveryCode()
      const orderId = uuidv4()
      
      // Passo 2: Criando transação PIX
      setProcessStep(2)
      await new Promise(resolve => setTimeout(resolve, 1500))
      
      const pixData = await createPix({
        amountReais: total,
        customer: {
          name: customer.name,
          document: customer.document,
          email: customer.email,
          phone: customer.phone
        },
        items: items
      })
      
      console.log('PIX Data recebido:', pixData)
      console.log('PIX EMV:', pixData.pix?.emv)
      console.log('PIX QR:', pixData.pix?.qr)
      console.log('PIX Hash:', pixData.hash)
      
      // Salvar pedido no banco
      const orderData: Omit<MimoOrder, 'created_at' | 'updated_at'> = {
        id: orderId,
        order_number: orderNumber,
        customer_name: customer.name,
        customer_email: customer.email,
        customer_phone: customer.phone,
        customer_document: customer.document,
        delivery_address: `${address.street}, ${address.number}${address.complement ? ', ' + address.complement : ''}, ${address.neighborhood}, ${address.city} - ${address.state}, ${address.cep}`,
        delivery_cep: address.cep,
        delivery_street: address.street,
        delivery_number: address.number,
        delivery_complement: address.complement || undefined,
        delivery_neighborhood: address.neighborhood,
        delivery_city: address.city,
        delivery_state: address.state,
        items: items,
        total_amount: total,
        delivery_code: deliveryCode,
        status: 'awaiting_payment',
        pix_emv: pixData.pix?.emv || pixData.emv || '',
        pix_qr: pixData.pix?.qr || pixData.qr || '',
        pix_hash: pixData.hash || pixData.pix?.hash || ''
      }
      
      console.log('Dados do pedido a serem salvos:', orderData)
      
      const { error } = await supabase
        .from('mimo_orders')
        .insert([orderData])
      
      if (error) {
        console.error('Erro ao salvar pedido:', error)
        throw error
      }
      
      console.log('Pedido salvo com sucesso!')
      
      // Passo 3: Pedido criado com sucesso
      setProcessStep(3)
      await new Promise(resolve => setTimeout(resolve, 800))
      
      setCreatedOrder({ ...orderData, created_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      setTrackingLink(`${window.location.origin}/rastreamento/${orderId}`)
      
    } catch (error) {
      console.error('Erro ao criar pedido:', error)
      alert('Erro ao criar pedido. Tente novamente.')
    }
  }
  
  const updateOrderStatus = async (newStatus: MimoOrder['status']) => {
    if (!createdOrder) return
    
    try {
      const { error } = await supabase
        .from('mimo_orders')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', createdOrder.id)
      
      if (error) throw error
      
      setCreatedOrder({ ...createdOrder, status: newStatus })
      alert(`Status atualizado para: ${newStatus}`)
    } catch (error) {
      console.error('Erro ao atualizar status:', error)
      alert('Erro ao atualizar status')
    }
  }
  
  if (createdOrder) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50">
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          {/* Header */}
          <div className="flex items-center gap-4 mb-8">
            <button 
              onClick={() => setCreatedOrder(null)}
              className="w-12 h-12 bg-pink-100 rounded-full flex items-center justify-center hover:bg-pink-200 transition-colors"
            >
              <ArrowLeft className="w-6 h-6 text-pink-600" />
            </button>
            <div className="flex items-center gap-4">
              <img 
                src="/images/logo_mimo_doce.png" 
                alt="Mimo Doce" 
                className="w-16 h-16 rounded-full object-cover"
              />
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-pink-500 to-purple-600 bg-clip-text text-transparent">Pedido Criado</h1>
                <p className="text-gray-600 text-lg">Mimo Doce - Natal/RN</p>
              </div>
            </div>
          </div>
          
          {/* Sucesso */}
          <div className="bg-gradient-to-br from-pink-100 to-purple-100 rounded-2xl p-8 mb-6 border border-pink-200 shadow-lg">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center shadow-lg">
                <Check className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-xl font-bold text-gray-800">
                Pedido gerado com sucesso - O pix também foi gerado dentro da página, envie para o cliente o link:
              </h2>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <label className="text-sm font-medium text-gray-700 mb-2 block">Link:</label>
                <div className="flex items-center gap-2">
                  <input 
                    type="text" 
                    value={`${window.location.origin}/rastreamento/${createdOrder.id}`}
                    readOnly
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-white text-sm"
                  />
                  <button
                    onClick={copyLink}
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors flex items-center gap-2"
                  >
                    {copiedLink ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                    {copiedLink ? 'Copiado!' : 'Copiar'}
                  </button>
                </div>
              </div>
            </div>
            
            <div className="flex gap-4 mt-8">
              <button
                onClick={() => updateOrderStatus('payment_confirmed')}
                className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white px-6 py-4 rounded-xl font-bold transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
              >
                Confirmar Pagamento e preparar pedido
              </button>
              <button
                onClick={() => updateOrderStatus('dispatched')}
                className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white px-6 py-4 rounded-xl font-bold transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
              >
                Pedido despachado (saiu para entrega)
              </button>
              <button
                onClick={() => updateOrderStatus('delivered')}
                className="flex-1 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white px-6 py-4 rounded-xl font-bold transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
              >
                Pedido entregue
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <button className="w-10 h-10 bg-pink-100 rounded-full flex items-center justify-center hover:bg-pink-200 transition-colors">
              <ArrowLeft className="w-5 h-5 text-pink-600" />
            </button>
            <div className="flex items-center gap-4">
              <img 
                src="/images/logo_mimo_doce.png" 
                alt="Mimo Doce" 
                className="w-16 h-16 rounded-full object-cover"
              />
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-pink-500 to-purple-600 bg-clip-text text-transparent">Novo Pedido</h1>
                <p className="text-gray-600 text-lg">Mimo Doce - Natal/RN</p>
              </div>
            </div>
          </div>
          
          <Link 
            to="/admin/pedidos"
            className="px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all font-medium flex items-center gap-2 shadow-lg"
          >
            <List size={20} />
            Ver Pedidos
          </Link>
        </div>
        
        {/* Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gradient-to-br from-pink-200 to-pink-100 rounded-2xl p-6 border border-pink-300 shadow-lg">
            <h3 className="font-bold text-pink-700 mb-2 text-lg">Pedido Mínimo</h3>
            <p className="text-pink-600 text-2xl font-black">R$ 20,00</p>
          </div>
          <div className="bg-gradient-to-br from-green-200 to-emerald-100 rounded-2xl p-6 border border-green-300 shadow-lg">
            <h3 className="font-bold text-green-700 mb-2 text-lg">Entrega Grátis</h3>
            <p className="text-green-600 text-2xl font-black">Todo RN</p>
          </div>
          <div className="bg-gradient-to-br from-purple-200 to-purple-100 rounded-2xl p-6 border border-purple-300 shadow-lg">
            <h3 className="font-bold text-purple-700 mb-2 text-lg">Cashback</h3>
            <p className="text-purple-600 text-2xl font-black">5% em todos os pedidos</p>
          </div>
        </div>
        
        {isProcessing ? (
          <div className="bg-blue-50 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
              <h2 className="text-lg font-semibold text-gray-800">Criando pedido...</h2>
            </div>
            
            <div className="space-y-2">
              <div className={`flex items-center gap-2 ${processStep >= 1 ? 'text-gray-700' : 'text-gray-400'}`}>
                <div className={`w-2 h-2 rounded-full ${processStep >= 1 ? 'bg-blue-600' : 'bg-gray-300'}`}></div>
                <span>Extraindo dados para página do pedido</span>
                {processStep > 1 && <Check className="w-4 h-4 text-green-600 ml-auto" />}
              </div>
              <div className={`flex items-center gap-2 ${processStep >= 2 ? 'text-gray-700' : 'text-gray-400'}`}>
                <div className={`w-2 h-2 rounded-full ${processStep >= 2 ? 'bg-blue-600' : 'bg-gray-300'}`}></div>
                <span>Criando transação PIX</span>
                {processStep > 2 && <Check className="w-4 h-4 text-green-600 ml-auto" />}
              </div>
              <div className={`flex items-center gap-2 ${processStep >= 3 ? 'text-gray-700' : 'text-gray-400'}`}>
                <div className={`w-2 h-2 rounded-full ${processStep >= 3 ? 'bg-green-600' : 'bg-gray-300'}`}></div>
                <span>Pedido criado com sucesso</span>
                {processStep >= 3 && <Check className="w-4 h-4 text-green-600 ml-auto" />}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Origem */}
            <div>
              <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                Origem
              </h2>
              <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-3">
                <p className="text-green-700">R. Joaquim Fagundes, 741 - Tirol, Natal - RN, 59020-450</p>
              </div>
            </div>
            
            {/* Dados do Cliente */}
            <div>
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Dados do Cliente</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">Nome Completo *</label>
                  <input 
                    type="text" 
                    value={customer.name}
                    onChange={(e) => setCustomer({...customer, name: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                    placeholder="Digite o nome completo"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">Email *</label>
                  <input 
                    type="email" 
                    value={customer.email}
                    onChange={(e) => setCustomer({...customer, email: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                    placeholder="Digite o email"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">Telefone *</label>
                  <input 
                    type="tel" 
                    value={customer.phone}
                    onChange={(e) => setCustomer({...customer, phone: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                    placeholder="(84) 99999-9999"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">CPF *</label>
                  <input 
                    type="text" 
                    value={customer.document}
                    onChange={(e) => setCustomer({...customer, document: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                    placeholder="000.000.000-00"
                  />
                </div>
              </div>
            </div>
            
            {/* Endereço de Entrega */}
            <div>
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Endereço de Entrega</h2>
              <div className="space-y-4">
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="text-sm font-medium text-gray-700 mb-2 block">CEP *</label>
                    <input 
                      type="text" 
                      value={address.cep}
                      onChange={(e) => setAddress({...address, cep: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                      placeholder="00000-000"
                      maxLength={8}
                    />
                  </div>
                  <button
                    onClick={handleCEPSearch}
                    className="mt-7 bg-pink-500 hover:bg-pink-600 text-white px-6 py-2 rounded-lg font-medium transition-colors"
                  >
                    Buscar
                  </button>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">Rua *</label>
                  <input 
                    type="text" 
                    value={address.street}
                    onChange={(e) => setAddress({...address, street: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                    placeholder="Nome da rua"
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">Número *</label>
                    <input 
                      type="text" 
                      value={address.number}
                      onChange={(e) => setAddress({...address, number: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                      placeholder="Número"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">Complemento</label>
                    <input 
                      type="text" 
                      value={address.complement}
                      onChange={(e) => setAddress({...address, complement: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                      placeholder="Apartamento, casa, etc."
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">Bairro *</label>
                    <input 
                      type="text" 
                      value={address.neighborhood}
                      onChange={(e) => setAddress({...address, neighborhood: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                      placeholder="Bairro"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">Cidade *</label>
                    <input 
                      type="text" 
                      value={address.city}
                      onChange={(e) => setAddress({...address, city: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                      placeholder="Cidade"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">Estado *</label>
                  <input 
                    type="text" 
                    value={address.state}
                    onChange={(e) => setAddress({...address, state: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                    placeholder="Estado"
                    maxLength={2}
                  />
                </div>
              </div>
            </div>
            
            {/* Itens do Pedido */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-800">Itens do Pedido</h2>
                <div className="flex gap-3">
                  <button className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2">
                    <Heart className="w-4 h-4" />
                    Catálogo
                  </button>
                  <button 
                    onClick={addItem}
                    className="bg-pink-500 hover:bg-pink-600 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Adicionar Item
                  </button>
                </div>
              </div>
              
              <div className="space-y-6">
                {items.map((item, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4">
                    <h3 className="font-medium text-gray-800 mb-3">Item {index + 1}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="text-sm font-medium text-gray-700 mb-2 block">Título *</label>
                        <input 
                          type="text" 
                          value={item.title}
                          onChange={(e) => updateItem(index, 'title', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                          placeholder="Nome do produto"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-700 mb-2 block">Preço Unitário *</label>
                        <input 
                          type="number" 
                          step="0.01"
                          value={item.priceReais}
                          onChange={(e) => updateItem(index, 'priceReais', parseFloat(e.target.value) || 0)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                          placeholder="0,00"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-700 mb-2 block">Quantidade *</label>
                        <input 
                          type="number" 
                          min="1"
                          value={item.quantity}
                          onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value) || 1)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                          placeholder="1"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Resumo */}
            <div className="bg-gray-50 rounded-lg p-6">
              <div className="space-y-2">
                <div className="flex justify-between text-gray-700">
                  <span>Subtotal:</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-green-600 font-medium">
                  <span>Cashback (5%):</span>
                  <span>+{formatCurrency(cashback)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold text-pink-600 pt-2 border-t border-gray-200">
                  <span>Total:</span>
                  <span>{formatCurrency(total)}</span>
                </div>
              </div>
            </div>
            
            {/* Botões */}
            <div className="flex gap-6 justify-end">
              <button className="px-10 py-4 bg-gray-300 hover:bg-gray-400 text-gray-700 rounded-xl font-bold text-lg transition-all duration-300 shadow-md hover:shadow-lg">
                Cancelar
              </button>
              <button 
                onClick={createOrder}
                disabled={!customer.name || !customer.email || !items[0].title}
                className="px-10 py-4 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 disabled:from-pink-300 disabled:to-purple-300 text-white rounded-xl font-bold text-lg transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 disabled:transform-none"
              >
                Criar Pedido
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}