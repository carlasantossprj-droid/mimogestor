import React from 'react'
import { Clock, ChefHat, Truck, User, CheckCircle } from 'lucide-react'
import { formatTime } from '../lib/utils'

interface OrderProgressProps {
  currentStatus: string
  timestamps?: Record<string, string>
}

const statusSteps = [
  {
    key: 'awaiting_payment',
    label: 'Aguardando pagamento',
    icon: Clock,
    color: 'text-orange-500',
    bgColor: 'bg-orange-100'
  },
  {
    key: 'payment_confirmed',
    label: 'Pedido sendo preparado',
    icon: ChefHat,
    color: 'text-blue-500',
    bgColor: 'bg-blue-100'
  },
  {
    key: 'dispatched',
    label: 'Saiu para entrega',
    icon: Truck,
    color: 'text-purple-500',
    bgColor: 'bg-purple-100'
  },
  {
    key: 'arriving',
    label: 'O entregador está chegando',
    icon: User,
    color: 'text-indigo-500',
    bgColor: 'bg-indigo-100'
  },
  {
    key: 'delivered',
    label: 'Pedido Entregue! - Obrigada pela preferência!',
    icon: CheckCircle,
    color: 'text-green-500',
    bgColor: 'bg-green-100'
  }
]

export default function OrderProgress({ currentStatus, timestamps = {} }: OrderProgressProps) {
  const getCurrentStepIndex = () => {
    return statusSteps.findIndex(step => step.key === currentStatus)
  }
  
  const currentStepIndex = getCurrentStepIndex()
  
  return (
    <div className="bg-white rounded-xl p-6 shadow-lg">
      <div className="relative">
        <div className="flex justify-between items-center">
          {statusSteps.map((step, index) => {
            const Icon = step.icon
            const isCompleted = index <= currentStepIndex
            const isCurrent = index === currentStepIndex
            
            return (
              <div key={step.key} className="flex flex-col items-center relative z-10">
                <div className={`
                  w-12 h-12 rounded-full flex items-center justify-center mb-2 transition-all duration-300
                  ${isCompleted ? step.bgColor : 'bg-gray-100'}
                `}>
                  <Icon className={`
                    w-6 h-6 transition-all duration-300
                    ${isCompleted ? step.color : 'text-gray-400'}
                  `} />
                </div>
                <div className="text-center max-w-20">
                  <p className={`
                    text-xs font-medium mb-1 transition-all duration-300
                    ${isCurrent ? 'text-gray-800' : isCompleted ? 'text-gray-600' : 'text-gray-400'}
                  `}>
                    {step.label}
                  </p>
                  <p className={`
                    text-xs transition-all duration-300
                    ${isCompleted ? 'text-gray-500' : 'text-gray-300'}
                  `}>
                    {timestamps[step.key] ? formatTime(new Date(timestamps[step.key])) : formatTime(new Date())}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
        
        {/* Linha de conexão */}
        <div className="absolute top-6 left-0 right-0 h-0.5 bg-gray-200 -z-0">
          <div 
            className="h-full bg-gradient-to-r from-orange-500 to-green-500 transition-all duration-500"
            style={{ width: `${(currentStepIndex / (statusSteps.length - 1)) * 100}%` }}
          />
        </div>
      </div>
    </div>
  )
}