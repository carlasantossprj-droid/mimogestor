import React, { useState, useEffect } from 'react'
import { ArrowLeft, Eye, Clock, CheckCircle, Truck, MapPin } from 'lucide-react'
import { supabase, type MimoOrder } from '../lib/supabase'
import { formatCurrency, maskPhone } from '../lib/utils'
import { Link } from 'react-router-dom'

export default function AdminListPage() {
  const [orders, setOrders] = useState<MimoOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string>('all')

  useEffect(() => {
    fetchOrders()
  }, [])

  const fetchOrders = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('mimo_orders')
        .select('*')
        .order('created_at', { ascending: false })
      
      if (error) throw error
      setOrders(data || [])
    } catch (error) {
      console.error('Erro ao buscar pedidos:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'awaiting_payment':
        return <Clock className="w-5 h-5 text-orange-500" />
      case 'payment_confirmed':
      case 'preparing':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'dispatched':
      case 'arriving':
        return <Truck className="w-5 h-5 text-blue-500" />
      case 'delivered':
        return <MapPin className="w-5 h-5 text-purple-500" />
      default:
        return <Clock className="w-5 h-5 text-gray-500" />
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'awaiting_payment':
        return 'Aguardando Pagamento'
      case 'payment_confirmed':
        return 'Pagamento Confirmado'
      case 'preparing':
        return 'Preparando'
      case 'dispatched':
        return 'Despachado'
      case 'arriving':
        return 'Chegando'
      case 'delivered':
        return 'Entregue'
      default:
        return 'Desconhecido'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'awaiting_payment':
        return 'bg-orange-100 text-orange-800'
      case 'payment_confirmed':
      case 'preparing':
        return 'bg-green-100 text-green-800'
      case 'dispatched':
      case 'arriving':
        return 'bg-blue-100 text-blue-800'
      case 'delivered':
        return 'bg-purple-100 text-purple-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const updateOrderStatus = async (orderId: string, newStatus: MimoOrder['status']) => {
    try {
      const { error } = await supabase
        .from('mimo_orders')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', orderId)
      
      if (error) throw error
      
      // Atualizar a lista local
      setOrders(prev => prev.map(order => 
        order.id === orderId ? { ...order, status: newStatus } : order
      ))
      
      alert(`Status atualizado para: ${getStatusText(newStatus)}`)
    } catch (error) {
      console.error('Erro ao atualizar status:', error)
      alert('Erro ao atualizar status')
    }
  }

  const filteredOrders = filter === 'all' 
    ? orders 
    : orders.filter(order => order.status === filter)

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link 
            to="/admin"
            className="w-12 h-12 bg-pink-100 rounded-full flex items-center justify-center hover:bg-pink-200 transition-colors"
          >
            <ArrowLeft className="w-6 h-6 text-pink-600" />
          </Link>
          <div className="flex items-center gap-4">
            <img 
              src="/images/logo_mimo_doce.png" 
              alt="Mimo Doce" 
              className="w-16 h-16 rounded-full object-cover"
            />
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-pink-500 to-purple-600 bg-clip-text text-transparent">Gerenciar Pedidos</h1>
              <p className="text-gray-600 text-lg">Mimo Doce - Natal/RN</p>
            </div>
          </div>
        </div>

        {/* Filtros */}
        <div className="flex gap-2 mb-6 overflow-x-auto">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
              filter === 'all' 
                ? 'bg-pink-500 text-white' 
                : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            Todos ({orders.length})
          </button>
          <button
            onClick={() => setFilter('awaiting_payment')}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
              filter === 'awaiting_payment' 
                ? 'bg-orange-500 text-white' 
                : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            Aguardando ({orders.filter(o => o.status === 'awaiting_payment').length})
          </button>
          <button
            onClick={() => setFilter('payment_confirmed')}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
              filter === 'payment_confirmed' 
                ? 'bg-green-500 text-white' 
                : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            Confirmados ({orders.filter(o => o.status === 'payment_confirmed').length})
          </button>
          <button
            onClick={() => setFilter('dispatched')}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
              filter === 'dispatched' 
                ? 'bg-blue-500 text-white' 
                : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            Despachados ({orders.filter(o => o.status === 'dispatched').length})
          </button>
        </div>

        {/* Lista de Pedidos */}
        <div className="space-y-4">
          {filteredOrders.map((order) => (
            <div key={order.id} className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-shadow">
              <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                {/* Info Principal */}
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    {getStatusIcon(order.status)}
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}>
                      {getStatusText(order.status)}
                    </span>
                    <span className="text-gray-500 text-sm">
                      {new Date(order.created_at).toLocaleString('pt-BR')}
                    </span>
                  </div>
                  
                  <h3 className="text-lg font-bold text-gray-800 mb-1">
                    {order.order_number} - {order.customer_name}
                  </h3>
                  
                  <p className="text-gray-600 text-sm mb-2">
                    {maskPhone(order.customer_phone)} • {order.customer_email}
                  </p>
                  
                  <p className="text-gray-600 text-sm">
                    {order.delivery_address}
                  </p>
                  
                  <div className="flex items-center gap-4 mt-3">
                    <span className="text-lg font-bold text-green-600">
                      {formatCurrency(order.total_amount)}
                    </span>
                    <span className="text-gray-500 text-sm">
                      {order.items.length} item{order.items.length > 1 ? 's' : ''}
                    </span>
                  </div>
                </div>

                {/* Ações */}
                <div className="flex flex-col gap-2 min-w-fit">
                  <Link
                    to={`/rastreamento/${order.id}`}
                    target="_blank"
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2 text-sm font-medium"
                  >
                    <Eye size={16} />
                    Ver Rastreamento
                  </Link>
                  
                  {order.status === 'awaiting_payment' && (
                    <button
                      onClick={() => updateOrderStatus(order.id, 'payment_confirmed')}
                      className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm font-medium"
                    >
                      Confirmar Pagamento
                    </button>
                  )}
                  
                  {order.status === 'payment_confirmed' && (
                    <button
                      onClick={() => updateOrderStatus(order.id, 'dispatched')}
                      className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm font-medium"
                    >
                      Despachar Pedido
                    </button>
                  )}
                  
                  {order.status === 'dispatched' && (
                    <button
                      onClick={() => updateOrderStatus(order.id, 'delivered')}
                      className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors text-sm font-medium"
                    >
                      Marcar Entregue
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
          
          {filteredOrders.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500 text-lg">Nenhum pedido encontrado</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
