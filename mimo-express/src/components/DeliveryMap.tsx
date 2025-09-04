import React, { useEffect, useRef, useState } from 'react'
import { MapPin, Navigation } from 'lucide-react'

interface DeliveryMapProps {
  deliveryAddress: string
  deliveryLat?: number
  deliveryLng?: number
  currentLat?: number
  currentLng?: number
  deliveryStatus: string
}

export default function DeliveryMap({ 
  deliveryAddress, 
  deliveryLat, 
  deliveryLng,
  currentLat,
  currentLng,
  deliveryStatus 
}: DeliveryMapProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<any>(null)
  const [routeControl, setRouteControl] = useState<any>(null)
  const [deliveryMarker, setDeliveryMarker] = useState<any>(null)
  const [isMapLoaded, setIsMapLoaded] = useState(false)
  
  // Coordenadas da origem (Mimo Doce)
  const originLat = -5.7945 // R. Joaquim Fagundes, 741 - Tirol, Natal - RN
  const originLng = -35.2110
  
  // Coordenadas do destino (padrão se não fornecidas)
  const destLat = deliveryLat || -5.7833
  const destLng = deliveryLng || -35.1997
  
  // Coordenadas atuais do entregador
  const motoboyLat = currentLat || originLat
  const motoboyLng = currentLng || originLng
  
  useEffect(() => {
    // Carregar Leaflet dinamicamente
    if (!window.L) {
      const leafletScript = document.createElement('script')
      leafletScript.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
      leafletScript.onload = () => {
        const leafletCSS = document.createElement('link')
        leafletCSS.rel = 'stylesheet'
        leafletCSS.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
        document.head.appendChild(leafletCSS)
        
        // Carregar plugin de roteamento
        const routingScript = document.createElement('script')
        routingScript.src = 'https://unpkg.com/leaflet-routing-machine@3.2.12/dist/leaflet-routing-machine.js'
        routingScript.onload = () => {
          const routingCSS = document.createElement('link')
          routingCSS.rel = 'stylesheet'
          routingCSS.href = 'https://unpkg.com/leaflet-routing-machine@3.2.12/dist/leaflet-routing-machine.css'
          document.head.appendChild(routingCSS)
          
          setIsMapLoaded(true)
        }
        document.head.appendChild(routingScript)
      }
      document.head.appendChild(leafletScript)
    } else {
      setIsMapLoaded(true)
    }
  }, [])
  
  useEffect(() => {
    if (!isMapLoaded || !mapRef.current || map) return
    
    const L = window.L
    
    // Criar mapa
    const newMap = L.map(mapRef.current).setView([originLat, originLng], 13)
    
    // Adicionar tiles do mapa
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(newMap)
    
    // Adicionar marcador da origem (Mimo Doce)
    const originIcon = L.divIcon({
      className: 'origin-marker',
      html: `
        <div style="
          background: linear-gradient(135deg, #FF69B4, #8A2BE2);
          width: 40px;
          height: 40px;
          border-radius: 50%;
          border: 3px solid white;
          box-shadow: 0 4px 12px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: 18px;
        ">
          🍰
        </div>
      `,
      iconSize: [40, 40],
      iconAnchor: [20, 20]
    })
    
    L.marker([originLat, originLng], { icon: originIcon })
      .addTo(newMap)
      .bindPopup('🍰 Mimo Doce<br>R. Joaquim Fagundes, 741 - Tirol')
    
    // Adicionar marcador do destino
    const destIcon = L.divIcon({
      className: 'dest-marker',
      html: `
        <div style="
          background: linear-gradient(135deg, #00D084, #10B981);
          width: 35px;
          height: 35px;
          border-radius: 50%;
          border: 3px solid white;
          box-shadow: 0 4px 12px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: 16px;
        ">
          🏠
        </div>
      `,
      iconSize: [35, 35],
      iconAnchor: [17, 17]
    })
    
    L.marker([destLat, destLng], { icon: destIcon })
      .addTo(newMap)
      .bindPopup(`🏠 Seu endereço<br>${deliveryAddress}`)
    
    // Criar controle de rota
    if ((window as any).L.Routing) {
      const routing = (window as any).L.Routing.control({
        waypoints: [
          L.latLng(originLat, originLng),
          L.latLng(destLat, destLng)
        ],
        routeWhileDragging: false,
        addWaypoints: false,
        createMarker: () => null, // Não criar marcadores automáticos
        lineOptions: {
          styles: [{
            color: '#FF4444',
            weight: 4,
            opacity: 0.8
          }]
        },
        show: false // Ocultar painel de instruções
      }).addTo(newMap)
      
      setRouteControl(routing)
    }
    
    setMap(newMap)
  }, [isMapLoaded, deliveryAddress, destLat, destLng])
  
  useEffect(() => {
    if (!map || !window.L) return
    
    const L = window.L
    
    // Remover marcador anterior do entregador
    if (deliveryMarker) {
      map.removeLayer(deliveryMarker)
    }
    
    // Adicionar marcador do entregador em movimento
    if (deliveryStatus === 'dispatched' || deliveryStatus === 'arriving') {
      const motoboyIcon = L.divIcon({
        className: 'motoboy-marker',
        html: `
          <div style="
            background: linear-gradient(135deg, #FF6B35, #F56500);
            width: 30px;
            height: 30px;
            border-radius: 50%;
            border: 2px solid white;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: bold;
            font-size: 14px;
            animation: bounce 2s infinite;
          ">
            🏍️
          </div>
        `,
        iconSize: [30, 30],
        iconAnchor: [15, 15]
      })
      
      const newDeliveryMarker = L.marker([motoboyLat, motoboyLng], { 
        icon: motoboyIcon 
      }).addTo(map)
      
      newDeliveryMarker.bindPopup('🏍️ Entregador a caminho!')
      
      setDeliveryMarker(newDeliveryMarker)
      
      // Animar movimento do marcador
      const animateMarker = () => {
        // Simular movimento gradual em direção ao destino
        const progress = Math.random() * 0.3 + 0.1 // 10% a 40% de progressão
        const currentLat = originLat + (destLat - originLat) * progress
        const currentLng = originLng + (destLng - originLng) * progress
        
        newDeliveryMarker.setLatLng([currentLat, currentLng])
      }
      
      const animationInterval = setInterval(animateMarker, 3000)
      
      return () => clearInterval(animationInterval)
    }
  }, [map, motoboyLat, motoboyLng, deliveryStatus, deliveryMarker])
  
  if (!isMapLoaded) {
    return (
      <div className="bg-white rounded-xl p-6 shadow-lg border border-pink-100">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Carregando mapa...</p>
          </div>
        </div>
      </div>
    )
  }
  
  return (
    <div className="bg-white rounded-xl shadow-lg border border-pink-100 overflow-hidden">
      <div className="p-4 bg-gradient-to-r from-pink-500 to-purple-600 text-white">
        <div className="flex items-center gap-2">
          <Navigation size={20} />
          <h3 className="font-bold text-lg">Rastreamento em Tempo Real</h3>
        </div>
        <p className="text-sm opacity-90 mt-1">
          Acompanhe a localização do seu pedido
        </p>
      </div>
      
      <div 
        ref={mapRef}
        className="h-64 w-full"
        style={{ background: '#f0f0f0' }}
      />
      
      <div className="p-4 bg-gray-50">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <MapPin size={16} />
          <span className="truncate">{deliveryAddress}</span>
        </div>
        
        <div className="grid grid-cols-2 gap-4 mt-3 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-gradient-to-r from-pink-500 to-purple-600"></div>
            <span>Mimo Doce (Origem)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-gradient-to-r from-green-400 to-emerald-500"></div>
            <span>Seu endereço</span>
          </div>
        </div>
        
        {(deliveryStatus === 'dispatched' || deliveryStatus === 'arriving') && (
          <div className="flex items-center gap-2 mt-2 text-xs">
            <div className="w-3 h-3 rounded-full bg-gradient-to-r from-orange-400 to-red-500 animate-pulse"></div>
            <span className="text-orange-600 font-medium">Entregador em movimento</span>
          </div>
        )}
      </div>
    </div>
  )
}

// Adicionar estilos CSS para animação
if (typeof document !== 'undefined') {
  const style = document.createElement('style')
  style.textContent = `
    @keyframes bounce {
      0%, 20%, 50%, 80%, 100% {
        transform: translateY(0);
      }
      40% {
        transform: translateY(-5px);
      }
      60% {
        transform: translateY(-3px);
      }
    }
    
    .motoboy-marker {
      animation: bounce 2s infinite;
    }
  `
  document.head.appendChild(style)
}