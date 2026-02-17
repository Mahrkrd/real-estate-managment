import ClientContractsList from '../../../../components/ClientContractsList'

export default function Page({ params }) {
  const { id } = params || {}
  return <ClientContractsList clientId={id} />
}
