import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Gerar código de entrega de 4 dígitos
export function generateDeliveryCode(): string {
  return Math.floor(1000 + Math.random() * 9000).toString()
}

// Gerar número de pedido único
export function generateOrderNumber(): string {
  const timestamp = Date.now().toString(36)
  const random = Math.random().toString(36).substring(2, 8)
  return `${timestamp}${random}`.toUpperCase()
}

// Calcular cashback (5%)
export function calculateCashback(amount: number): number {
  return Math.round(amount * 0.05 * 100) / 100
}

// Formatar moeda brasileira
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value)
}

// Formatar horário para exibição
export function formatTime(date: Date): string {
  return date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

// Adicionar minutos a uma data
export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60000)
}

// Mascarar CPF
export function maskCPF(cpf: string): string {
  return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
}

// Mascarar telefone
export function maskPhone(phone: string): string {
  return phone.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3')
}

// Gerar dados fake de entregador
export function generateFakeDeliveryPerson() {
  const deliveryPersons = [
    {
      name: 'Wanderson',
      vehicle: 'Honda CG 150',
      color: 'VERMELHA',
      photo: '/images/motoboy_1.png'
    },
    {
      name: 'Carlos',
      vehicle: 'Yamaha YBR 125',
      color: 'AZUL',
      photo: '/images/motoboy_2.png'
    },
    {
      name: 'Marcos',
      vehicle: 'Suzuki Intruder',
      color: 'PRETA',
      photo: '/images/motoboy_3.png'
    }
  ]
  
  return deliveryPersons[Math.floor(Math.random() * deliveryPersons.length)]
}

// Gerar mensagens fake do entregador
export function generateDeliveryMessages() {
  const messages = [
    'Olá, irei fazer sua entrega hoje, já estou a caminho.',
    'Oi! Acabei de pegar seu pedido, estou indo aí.',
    'Olá! Seu pedido está comigo, chegando em breve.',
    'Oi, já estou próximo do seu endereço!'
  ]
  
  return messages[Math.floor(Math.random() * messages.length)]
}

// Gerar respostas automáticas do chat
export function generateChatResponses() {
  const responses = [
    { message: 'Olá! Já peguei seu pedido e estou a caminho.', delay: 2000 },
    { message: 'Estou seguindo o GPS, chegando em breve!', delay: 1500 },
    { message: 'Já estou próximo, pode ficar tranquilo(a)!', delay: 1800 },
    { message: 'Chegando em 2 minutinhos!', delay: 1200 },
    { message: 'Obrigado! Entrega realizada com sucesso.', delay: 1000 }
  ]
  
  return responses[Math.floor(Math.random() * responses.length)]
}