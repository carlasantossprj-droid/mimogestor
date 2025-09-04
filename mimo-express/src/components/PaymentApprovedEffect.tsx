import React, { useEffect, useState } from 'react'
import { Check, Heart } from 'lucide-react'

interface PaymentApprovedEffectProps {
  isVisible: boolean
  onHide: () => void
}

export default function PaymentApprovedEffect({ isVisible, onHide }: PaymentApprovedEffectProps) {
  const [phase, setPhase] = useState<'entering' | 'visible' | 'exiting' | 'hidden'>('hidden')
  
  useEffect(() => {
    if (isVisible) {
      setPhase('entering')
      
      // Fase 1: Mostrar animação
      const enterTimer = setTimeout(() => {
        setPhase('visible')
      }, 100)
      
      // Fase 2: Começar a sair após 3 segundos
      const exitTimer = setTimeout(() => {
        setPhase('exiting')
      }, 4000)
      
      // Fase 3: Ocultar completamente após fade out
      const hideTimer = setTimeout(() => {
        setPhase('hidden')
        onHide()
      }, 5000)
      
      return () => {
        clearTimeout(enterTimer)
        clearTimeout(exitTimer)
        clearTimeout(hideTimer)
      }
    }
  }, [isVisible, onHide])
  
  if (phase === 'hidden') return null
  
  return (
    <div 
      className={`
        fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 transition-all duration-1000
        ${phase === 'entering' ? 'opacity-0 scale-95' : ''}
        ${phase === 'visible' ? 'opacity-100 scale-100' : ''}
        ${phase === 'exiting' ? 'opacity-0 scale-105' : ''}
      `}
    >
      <div 
        className={`
          bg-white rounded-3xl p-8 max-w-md mx-4 text-center shadow-2xl transform transition-all duration-1000
          ${phase === 'entering' ? 'scale-75 rotate-12' : ''}
          ${phase === 'visible' ? 'scale-100 rotate-0' : ''}
          ${phase === 'exiting' ? 'scale-110 -rotate-6' : ''}
        `}
      >
        {/* Ícone principal animado */}
        <div className="relative mb-6">
          <div 
            className={`
              w-24 h-24 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center mx-auto shadow-2xl
              ${phase === 'visible' ? 'animate-bounce' : ''}
            `}
          >
            <Check size={48} className="text-white" />
          </div>
          
          {/* Partículas de celebração */}
          {phase === 'visible' && (
            <>
              <div className="absolute -top-2 -right-2 w-4 h-4 bg-pink-400 rounded-full animate-ping"></div>
              <div className="absolute -bottom-2 -left-2 w-3 h-3 bg-purple-400 rounded-full animate-ping animation-delay-200"></div>
              <div className="absolute top-4 -left-4 w-2 h-2 bg-yellow-400 rounded-full animate-ping animation-delay-400"></div>
              <div className="absolute bottom-4 -right-4 w-3 h-3 bg-blue-400 rounded-full animate-ping animation-delay-600"></div>
            </>
          )}
        </div>
        
        {/* Título principal */}
        <h2 className="text-3xl font-bold text-green-600 mb-2">Pagamento Aprovado!</h2>
        
        {/* Mensagem */}
        <p className="text-gray-700 text-lg leading-relaxed mb-6">
          Seu pedido foi aprovado e já está sendo preparado com muito carinho! 
        </p>
        
        {/* Logos */}
        <div className="flex items-center justify-center gap-4 mb-4">
          <img 
            src="/images/mimozinho.png" 
            alt="Mimozinho" 
            className="w-12 h-12 rounded-full object-cover animate-pulse"
          />
          <Heart className="w-6 h-6 text-pink-500 animate-pulse" />
          <img 
            src="/images/mimo_pay.png" 
            alt="Mimo Pay" 
            className="h-8 object-contain animate-pulse"
          />
        </div>
        
        {/* Mensagem de agradecimento */}
        <p className="text-sm text-gray-600 italic">
          Obrigado por escolher a Mimo Doce! ❤️
        </p>
        
        {/* Barra de progresso do fade out */}
        {phase === 'exiting' && (
          <div className="mt-4">
            <div className="w-full bg-gray-200 rounded-full h-1">
              <div className="bg-pink-500 h-1 rounded-full animate-pulse" style={{width: '100%'}}></div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}