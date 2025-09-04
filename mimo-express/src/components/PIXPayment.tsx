import React, { useState, useEffect } from 'react'
import { Copy, Check, RefreshCw, Clock, QrCode } from 'lucide-react'
import { formatCurrency } from '../lib/utils'

interface PIXPaymentProps {
  pixEmv: string
  pixQr?: string
  orderNumber: string
  amount: number
  onExpired?: () => void
}

export default function PIXPayment({ pixEmv, pixQr, orderNumber, amount, onExpired }: PIXPaymentProps) {
  const [copiedEmv, setCopiedEmv] = useState(false)
  const [timeLeft, setTimeLeft] = useState(5 * 60) // 5 minutos em segundos
  const [isExpired, setIsExpired] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  
  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            setIsExpired(true)
            return 0
          }
          return prev - 1
        })
      }, 1000)
      
      return () => clearInterval(timer)
    }
  }, [timeLeft])
  
  useEffect(() => {
    // Reset timer quando um novo PIX é gerado
    if (pixEmv && !isExpired) {
      setTimeLeft(5 * 60)
      setIsExpired(false)
    }
  }, [pixEmv])
  
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }
  
  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedEmv(true)
      setTimeout(() => setCopiedEmv(false), 2000)
    } catch (err) {
      console.error('Erro ao copiar:', err)
    }
  }
  
  const handleRegeneratePixClick = async () => {
    if (onExpired) {
      setIsGenerating(true)
      await onExpired()
      setIsGenerating(false)
    }
  }
  
  // Simular pagamento para testes (botão temporário)
  const simulatePayment = async () => {
    if (!pixEmv) return
    
    try {
      // Extrair hash do EMV code (simulação)
      const hash = `MIMO${Date.now()}${Math.random().toString(36).substring(2, 8).toUpperCase()}`
      
      await fetch('https://ylxyusowvggopibhvppg.supabase.co/functions/v1/webhook-pix', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          action: 'simulate_payment',
          hash: hash
        })
      })
      
      alert('Pagamento simulado! A página será atualizada em alguns segundos.')
    } catch (error) {
      console.error('Erro ao simular pagamento:', error)
      alert('Erro ao simular pagamento')
    }
  }
  
  return (
    <div className="bg-white rounded-2xl p-8 shadow-lg border border-pink-100">
      <div className="text-center mb-8">
        <div className="flex items-center justify-center gap-3 mb-4">
          <img 
            src="/images/pix_logo.png" 
            alt="PIX" 
            className="w-12 h-12 object-contain"
          />
          <h3 className="text-2xl font-bold text-gray-800">Pagamento PIX</h3>
        </div>
        
        {/* Timer */}
        <div className={`
          inline-flex items-center gap-2 px-4 py-2 rounded-full font-mono text-lg font-bold transition-colors
          ${isExpired ? 'bg-red-100 text-red-600' : timeLeft < 60 ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'}
        `}>
          <Clock size={20} />
          {isExpired ? 'EXPIRADO' : formatTime(timeLeft)}
        </div>
        
        {isExpired && (
          <p className="text-red-600 text-sm mt-2 font-medium">
            Código PIX expirado. Gere um novo código para continuar.
          </p>
        )}
      </div>
      
      {/* Informações do pagamento */}
      <div className="bg-gradient-to-br from-pink-50 to-purple-50 rounded-xl p-6 mb-6 border border-pink-100">
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <p className="text-gray-600 text-sm">Pedido:</p>
            <p className="font-bold text-gray-800">{orderNumber}</p>
          </div>
          <div>
            <p className="text-gray-600 text-sm">Valor:</p>
            <p className="font-bold text-2xl text-green-600">{formatCurrency(amount)}</p>
          </div>
        </div>
        
        <div className="text-center">
          <p className="text-gray-600 text-sm mb-2">Para:</p>
          <p className="font-bold text-purple-600">MIMO DOCE COMERCIO DE ALIMENTOS</p>
        </div>
      </div>
      
      {/* QR Code */}
      {pixQr && !isExpired && (
        <div className="text-center mb-6">
          <div className="bg-white p-4 rounded-xl shadow-inner border-2 border-dashed border-gray-200 inline-block">
            <img 
              src={pixQr} 
              alt="QR Code PIX" 
              className="w-48 h-48 mx-auto mb-2"
            />
            <div className="flex items-center justify-center gap-2 text-gray-600">
              <QrCode size={16} />
              <span className="text-sm">Escaneie o QR Code</span>
            </div>
          </div>
        </div>
      )}
      
      {/* Código PIX */}
      {pixEmv && !isExpired && (
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Ou copie o código PIX:
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={pixEmv}
              readOnly
              className="flex-1 px-3 py-3 border border-gray-300 rounded-lg bg-gray-50 font-mono text-sm break-all"
              style={{ wordBreak: 'break-all' }}
            />
            <button
              onClick={() => copyToClipboard(pixEmv)}
              className="px-4 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-2 min-w-fit"
            >
              {copiedEmv ? <Check size={16} /> : <Copy size={16} />}
              {copiedEmv ? 'Copiado!' : 'Copiar'}
            </button>
          </div>
        </div>
      )}
      
      {/* Botões de ação */}
      <div className="space-y-3">
        {isExpired && (
          <button
            onClick={handleRegeneratePixClick}
            disabled={isGenerating}
            className="w-full py-3 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-lg hover:from-pink-600 hover:to-purple-700 transition-all font-bold flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isGenerating ? (
              <>
                <RefreshCw className="animate-spin" size={20} />
                Gerando novo PIX...
              </>
            ) : (
              <>
                <RefreshCw size={20} />
                Gerar Novo PIX
              </>
            )}
          </button>
        )}
        
        {/* Botão de teste (temporário) */}
        {pixEmv && !isExpired && (
          <button
            onClick={simulatePayment}
            className="w-full py-2 bg-gradient-to-r from-green-400 to-emerald-500 text-white rounded-lg hover:from-green-500 hover:to-emerald-600 transition-all font-medium text-sm"
          >
            💳 Simular Pagamento (TESTE)
          </button>
        )}
      </div>
      
      {/* Instruções */}
      <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-100">
        <h4 className="font-bold text-blue-800 mb-2">📱 Como pagar:</h4>
        <ol className="text-blue-700 text-sm space-y-1 list-decimal list-inside">
          <li>Abra o app do seu banco</li>
          <li>Escolha a opção PIX</li>
          <li>Escaneie o QR Code ou copie o código</li>
          <li>Confirme o pagamento</li>
          <li>Aguarde a confirmação automática</li>
        </ol>
      </div>
    </div>
  )
}