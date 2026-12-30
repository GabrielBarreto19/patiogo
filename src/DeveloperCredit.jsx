export default function DeveloperCredit({ about = false }) {
  return <footer className="developer-credit">
    {about && <h2>Sobre o PatioGo</h2>}
    <p>Desenvolvido por <strong>Gabriel Barreto</strong></p>
  </footer>
}
