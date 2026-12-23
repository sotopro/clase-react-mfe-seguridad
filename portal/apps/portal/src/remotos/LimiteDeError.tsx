import { Component, type ReactNode } from 'react'

interface Props { children: ReactNode; respaldo: (reintentar: () => void) => ReactNode; onReintentar: () => void }

/** En React 19 los límites de error siguen siendo clases: no hay un hook equivalente. */
export class LimiteDeError extends Component<Props, { fallo: boolean }> {
  override state = { fallo: false }
  static getDerivedStateFromError() { return { fallo: true } }
  #reintentar = () => {
    this.props.onReintentar()
    this.setState({ fallo: false })
  }
  override render() {
    return this.state.fallo ? this.props.respaldo(this.#reintentar) : this.props.children
  }
}
