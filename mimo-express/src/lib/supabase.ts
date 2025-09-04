import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://ylxyusowvggopibhvppg.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlseHl1c293dmdnb3BpYmh2cHBnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTcwMDY5NzgsImV4cCI6MjA3MjU4Mjk3OH0.IsTpiu0FRJ-mBmf7Ax7WmX2xTcNcq18Px9H7SFCLa8Y'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Tipos para as tabelas
export interface MimoOrder {
  id: string
  order_number: string
  customer_name: string
  customer_email: string
  customer_phone: string
  customer_document: string
  delivery_address: string
  delivery_cep: string
  delivery_street: string
  delivery_number: string
  delivery_complement?: string
  delivery_neighborhood: string
  delivery_city: string
  delivery_state: string
  items: OrderItem[]
  total_amount: number
  delivery_code: string
  status: 'awaiting_payment' | 'payment_confirmed' | 'preparing' | 'dispatched' | 'arriving' | 'delivered'
  pix_emv?: string
  pix_qr?: string
  pix_hash?: string
  created_at: string
  updated_at: string
}

export interface OrderItem {
  title: string
  priceReais: number
  quantity: number
}

export interface MimoDeliveryTracking {
  id: string
  order_id: string
  delivery_person_name?: string
  delivery_person_photo?: string
  delivery_vehicle?: string
  delivery_vehicle_color?: string
  delivery_status: 'searching' | 'accepted' | 'picked_up' | 'on_the_way' | 'arriving' | 'delivered'
  current_lat?: number
  current_lng?: number
  estimated_arrival?: string
  created_at: string
  updated_at: string
}

export interface MimoChatMessage {
  id: string
  order_id: string
  message: string
  sender: 'delivery' | 'customer'
  created_at: string
}

// Função para criar PIX
export async function createPix(orderData: {
  amountReais: number
  customer: {
    name: string
    document: string
    email: string
    phone: string
  }
  items: OrderItem[]
}) {
  console.log('Enviando request para criar PIX:', orderData)
  
  const response = await fetch('https://ylxyusowvggopibhvppg.supabase.co/functions/v1/create_or_fetch_pix', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'apikey': supabaseAnonKey
    },
    body: JSON.stringify(orderData)
  })
  
  console.log('Response status:', response.status)
  
  if (!response.ok) {
    console.error('Erro na response:', response.status, response.statusText)
    const errorText = await response.text()
    console.error('Error body:', errorText)
    throw new Error(`Erro ao criar PIX: ${response.status} - ${errorText}`)
  }
  
  const result = await response.json()
  console.log('PIX criado com sucesso:', result)
  return result
}

// Função para buscar PIX existente
export async function fetchPix(hash: string) {
  const response = await fetch('https://ylxyusowvggopibhvppg.supabase.co/functions/v1/create_or_fetch_pix', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'apikey': supabaseAnonKey
    },
    body: JSON.stringify({ hash })
  })
  
  if (!response.ok) {
    throw new Error(`Erro ao buscar PIX: ${response.status}`)
  }
  
  return await response.json()
}