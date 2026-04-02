import { useParams } from 'react-router-dom'
import ClientContractsA4 from '../components/ClientContractsA4'

export default function ClientContractsA4Page() {
  const { id } = useParams()
  return <ClientContractsA4 clientId={id} />
}
