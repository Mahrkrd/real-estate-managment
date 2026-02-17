import ClientProfileDetail from '../../../components/ClientProfileDetail'

export default function Page({ params }) {
  const { id } = params || {}
  return <ClientProfileDetail clientId={id} />
}
