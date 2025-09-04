import React, { useState, useEffect } from 'react'
import { Clock } from 'lucide-react'

interface PIXTimerProps {
  onExpired: () => void
  initialMinutes?: number
}

export default function PIXTimer({ onExpired, initialMinutes = 5 }: PIXTimerProps) {
  const [timeLeft, setTimeLeft] = useState(initialMinutes * 60)
  
  useEffect(() => {
    if (timeLeft <= 0) {
      onExpired()
      return
    }
    
    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1)
    }, 1000)
    
    return () => clearInterval(timer)
  }, [timeLeft, onExpired])
  
  const minutes = Math.floor(timeLeft / 60)
  const seconds = timeLeft % 60
  const percentage = (timeLeft / (initialMinutes * 60)) * 100
  
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm text-gray-600">
        <Clock className="w-4 h-4" />
        <span>O tempo para você pagar expira em: {minutes}:{seconds.toString().padStart(2, '0')}</span>
      </div>
      
      {/* Barra visual */}
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div 
          className="bg-gradient-to-r from-red-500 to-orange-500 h-2 rounded-full transition-all duration-1000"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}