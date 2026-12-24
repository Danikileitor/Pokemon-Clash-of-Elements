import { Component, type ReactNode } from 'react';
import { useGraphics } from '@/game/graphics';

interface Props {
  /** Qué se dibuja si lo de dentro falla (el dibujo clásico). */
  fallback: ReactNode;
  children: ReactNode;
}

/**
 * Red de seguridad del dibujo mejorado: si un componente de dentro lanza un error al dibujarse, se avisa a los
 * ajustes gráficos (que pasan a «Clásico» en esta sesión) y se dibuja el respaldo, sin romper el mundo.
 */
export class RenderBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    useGraphics.getState().reportEnhancedFailure(error instanceof Error ? error.message : String(error));
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
