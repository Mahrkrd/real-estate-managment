import { useParams } from 'react-router-dom'
import ClientContractsList from '../components/ClientContractsList'

export default function ClientContractsPage() {
  const { id } = useParams()
  return <ClientContractsList clientId={id} />
}
