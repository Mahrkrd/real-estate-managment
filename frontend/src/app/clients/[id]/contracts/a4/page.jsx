import ClientContractsA4 from '../../../../../components/ClientContractsA4'

export default function Page({ params }) {
  const { id } = params || {}
  return <ClientContractsA4 clientId={id} />
}
