import React, { useEffect, useState } from 'react'
import { Check, Clock, Truck, MapPin, CheckCircle } from 'lucide-react'

interface HorizontalProgressProps {
  currentStatus: 'awaiting_payment' | 'payment_confirmed' | 'preparing' | 'dispatched' | 'arriving' | 'delivered'
}

const statusSteps = [
  { key: 'awaiting_payment', label: 'Aguardando Pagamento', icon: Clock },
  { key: 'payment_confirmed', label: 'Pagamento Confirmado', icon: Check },
  { key: 'preparing', label: 'Preparando Pedido', icon: Clock },
  { key: 'dispatched', label: 'Saiu para Entrega', icon: Truck },
  { key: 'arriving', label: 'Chegando', icon: MapPin },
  { key: 'delivered', label: 'Entregue', icon: CheckCircle }
]

export default function HorizontalProgress({ currentStatus }: HorizontalProgressProps) {
  const [animatedProgress, setAnimatedProgress] = useState(0)
  const currentIndex = statusSteps.findIndex(step => step.key === currentStatus)
  const targetProgress = currentIndex >= 0 ? ((currentIndex + 1) / statusSteps.length) * 100 : 0
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedProgress(targetProgress)
    }, 300)
    
    return () => clearTimeout(timer)
  }, [targetProgress])
  
  return (
    <div className="bg-white rounded-xl p-6 shadow-lg mb-4 border border-pink-100">
      <h2 className="text-lg font-bold text-gray-800 mb-4 text-center">Acompanhamento do Pedido</h2>
      
      {/* Container da barra de progresso - mais compacto */}
      <div className="relative mb-4">
        {/* Linha de fundo */}
        <div className="absolute top-4 left-0 w-full h-1 bg-gray-200 rounded-full"></div>
        
        {/* Linha de progresso animada */}
        <div 
          className="absolute top-4 left-0 h-1 bg-gradient-to-r from-green-400 to-emerald-500 rounded-full transition-all duration-1000 ease-out shadow-lg"
          style={{ 
            width: `${animatedProgress}%`,
            boxShadow: '0 0 8px rgba(34, 197, 94, 0.4)'
          }}
        >
          {/* Efeito de movimento na linha */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-30 animate-pulse rounded-full"></div>
        </div>
        
        {/* Steps - mais compactos */}
        <div className="relative flex justify-between">
          {statusSteps.map((step, index) => {
            const Icon = step.icon
            const isCompleted = index <= currentIndex
            const isCurrent = index === currentIndex
            
            return (
              <div key={step.key} className="flex flex-col items-center">
                {/* Ícone do step - menor */}
                <div 
                  className={`
                    w-8 h-8 rounded-full flex items-center justify-center transition-all duration-500 shadow-md
                    ${isCompleted 
                      ? 'bg-gradient-to-br from-green-400 to-emerald-500 text-white scale-110' 
                      : 'bg-gray-200 text-gray-400'
                    }
                    ${isCurrent ? 'animate-pulse ring-2 ring-green-200' : ''}
                  `}
                >
                  <Icon size={14} />
                </div>
                
                {/* Label do step - mais compacto */}
                <div className="mt-2 text-center">
                  <p 
                    className={`
                      text-xs font-medium transition-colors duration-300
                      ${isCompleted ? 'text-green-600' : 'text-gray-500'}
                      ${isCurrent ? 'font-bold' : ''}
                    `}
                  >
                    {step.label}
                  </p>
                  
                  {isCurrent && (
                    <div className="mt-1">
                      <div className="inline-flex items-center px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-xs font-medium animate-pulse">
                        <div className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1 animate-ping"></div>
                        Em andamento
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
      
      {/* Status adicional - mais compacto */}
      <div className="bg-gradient-to-r from-pink-50 to-purple-50 rounded-lg p-3 border border-pink-100">
        <div className="flex items-center justify-center">
          <div className="text-center">
            <p className="text-gray-600 text-xs mb-1">Status Atual:</p>
            <p className="text-sm font-bold text-pink-600">
              {statusSteps[currentIndex]?.label || 'Status desconhecido'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}