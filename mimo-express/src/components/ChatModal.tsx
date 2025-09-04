import React, { useState, useEffect, useRef } from 'react'
import { X, Send, MessageCircle, Clock } from 'lucide-react'
import { supabase, type MimoChatMessage } from '../lib/supabase'

interface ChatModalProps {
  isOpen: boolean
  onClose: () => void
  orderId: string
  deliveryPersonName: string
  deliveryPersonPhoto?: string
}

// Mensagens automáticas do entregador
const autoResponses = [
  'Oi! Já peguei seu pedido aqui na Mimo Doce, saindo agora para a entrega! 🚚',
  'Estou a caminho! Previsão de chegada em uns 20 minutinhos ⏰',
  'Trânsito um pouco carregado hoje, mas já estou chegando no seu bairro!',
  'Chegando em 5 minutos! Já pode ir preparando o dinheiro ou aguardar a confirmação do PIX 😄',
  'Obrigado pela preferência! Sua entrega foi um sucesso! 🎉',
  'Qualquer coisa é só chamar! Boa tarde e aproveite os docinhos! 🍰'
]

const quickReplies = [
  'Quanto tempo ainda?',
  'Já chegou?',
  'Obrigado!',
  'Ok, aguardando'
]

export default function ChatModal({ isOpen, onClose, orderId, deliveryPersonName, deliveryPersonPhoto }: ChatModalProps) {
  const [messages, setMessages] = useState<MimoChatMessage[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [autoResponseIndex, setAutoResponseIndex] = useState(0)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  
  useEffect(() => {
    if (isOpen) {
      fetchMessages()
    }
  }, [isOpen, orderId])
  
  useEffect(() => {
    scrollToBottom()
  }, [messages])
  
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }
  
  const fetchMessages = async () => {
    try {
      const { data, error } = await supabase
        .from('mimo_chat_messages')
        .select('*')
        .eq('order_id', orderId)
        .order('created_at', { ascending: true })
      
      if (error) throw error
      setMessages(data || [])
    } catch (error) {
      console.error('Erro ao carregar mensagens:', error)
    }
  }
  
  const sendMessage = async (messageText: string) => {
    if (!messageText.trim()) return
    
    try {
      // Adicionar mensagem do cliente
      const { error } = await supabase
        .from('mimo_chat_messages')
        .insert({
          order_id: orderId,
          message: messageText,
          sender: 'customer'
        })
      
      if (error) throw error
      
      // Atualizar lista de mensagens
      await fetchMessages()
      setNewMessage('')
      
      // Simular resposta automática do entregador
      setTimeout(() => {
        sendAutoResponse()
      }, 1500 + Math.random() * 2000) // Entre 1.5 a 3.5 segundos
      
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error)
    }
  }
  
  const sendAutoResponse = async () => {
    setIsTyping(true)
    
    // Simular tempo de digitação
    setTimeout(async () => {
      try {
        const responseMessage = autoResponses[autoResponseIndex % autoResponses.length]
        
        const { error } = await supabase
          .from('mimo_chat_messages')
          .insert({
            order_id: orderId,
            message: responseMessage,
            sender: 'delivery'
          })
        
        if (error) throw error
        
        setAutoResponseIndex(prev => prev + 1)
        await fetchMessages()
        setIsTyping(false)
        
      } catch (error) {
        console.error('Erro ao enviar resposta automática:', error)
        setIsTyping(false)
      }
    }, 2000 + Math.random() * 1000) // 2-3 segundos "digitando"
  }
  
  const handleQuickReply = (reply: string) => {
    sendMessage(reply)
  }
  
  if (!isOpen) return null
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end justify-center z-50 p-4">
      <div className="bg-white rounded-t-3xl w-full max-w-md h-96 flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-t-3xl">
          <div className="flex items-center gap-3">
            {deliveryPersonPhoto ? (
              <img 
                src={deliveryPersonPhoto}
                alt={deliveryPersonName}
                className="w-10 h-10 rounded-full object-cover border-2 border-white"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                <MessageCircle size={20} />
              </div>
            )}
            <div>
              <h3 className="font-bold">{deliveryPersonName}</h3>
              <p className="text-sm opacity-90">Entregador</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 transition-colors flex items-center justify-center"
          >
            <X size={20} />
          </button>
        </div>
        
        {/* Mensagens */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((message) => (
            <div 
              key={message.id}
              className={`flex ${message.sender === 'customer' ? 'justify-end' : 'justify-start'}`}
            >
              <div 
                className={`
                  max-w-xs px-3 py-2 rounded-2xl text-sm
                  ${message.sender === 'customer' 
                    ? 'bg-blue-500 text-white rounded-br-sm' 
                    : 'bg-gray-100 text-gray-800 rounded-bl-sm'
                  }
                `}
              >
                {message.message}
                <div className={`text-xs mt-1 opacity-70`}>
                  {new Date(message.created_at).toLocaleTimeString('pt-BR', {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </div>
              </div>
            </div>
          ))}
          
          {/* Indicador de digitação */}
          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-gray-100 text-gray-600 px-4 py-2 rounded-2xl rounded-bl-sm text-sm flex items-center gap-2">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse"></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{animationDelay: '0.4s'}}></div>
                </div>
                <span>digitando...</span>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
        
        {/* Respostas rápidas */}
        {messages.length === 0 && (
          <div className="px-4 pb-2">
            <div className="flex flex-wrap gap-2">
              {quickReplies.map((reply, index) => (
                <button
                  key={index}
                  onClick={() => handleQuickReply(reply)}
                  className="px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded-full text-sm text-gray-700 transition-colors"
                >
                  {reply}
                </button>
              ))}
            </div>
          </div>
        )}
        
        {/* Input */}
        <div className="p-4 border-t border-gray-200">
          <div className="flex gap-2">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && sendMessage(newMessage)}
              placeholder="Digite sua mensagem..."
              className="flex-1 px-3 py-2 border border-gray-300 rounded-full focus:outline-none focus:border-pink-500 text-sm"
            />
            <button
              onClick={() => sendMessage(newMessage)}
              disabled={!newMessage.trim() || isTyping}
              className="w-10 h-10 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-full flex items-center justify-center hover:from-pink-600 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}