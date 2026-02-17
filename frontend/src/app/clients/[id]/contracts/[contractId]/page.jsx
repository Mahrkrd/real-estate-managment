import ClientContractDetail from '../../../../../components/ClientContractDetail'

export default function Page({ params }) {
  const { id, contractId } = params || {}
  return <ClientContractDetail clientId={id} contractId={contractId} />
}
