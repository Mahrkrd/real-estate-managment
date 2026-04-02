import { useParams } from 'react-router-dom'
import ClientContractDetail from '../components/ClientContractDetail'

export default function ClientContractDetailPage() {
  const { id, contractId } = useParams()
  return <ClientContractDetail clientId={id} contractId={contractId} />
}
