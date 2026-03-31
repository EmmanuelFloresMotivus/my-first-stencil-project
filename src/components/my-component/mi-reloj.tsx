import { Component, State, h } from '@stencil/core';

@Component({
  tag: 'mi-reloj',
  shadow: true,
})
export class MiReloj {
  // 1. EL ESTADO: 'time' lleva el decorador @State() porque queremos
  // que el HTML se actualice cada vez que este número cambie.
  @State() time: number = 0;

  // Un estado extra solo para saber si el reloj está corriendo y deshabilitar botones
  @State() isRunning: boolean = true;

  // 2. EL IDENTIFICADOR: 'timer' es una propiedad privada normal de la clase.
  // NO lleva @State() porque el hecho de que guarde el ID "45" o "112"
  // no le importa en absoluto al usuario ni a la pantalla.
  private timer: number;

  // 3. SE CONECTA AL DOM: Arrancamos el motor
  connectedCallback() {
    this.iniciarReloj();
  }

  // 4. SE DESCONECTA DEL DOM: Apagamos el motor para evitar Memory Leaks
  disconnectedCallback() {
    this.limpiarIntervalo();
  }

  // --- MÉTODOS DE CONTROL ---

  private iniciarReloj = () => {
    // Primero limpiamos por si acaso, para evitar crear múltiples intervalos
    this.limpiarIntervalo();

    // Guardamos el ID del intervalo en nuestra propiedad privada
    this.timer = window.setInterval(() => {
      this.time++; // Aquí actualizamos el estado, lo que redibuja la pantalla
    }, 1000);

    console.log(this.timer);

    this.isRunning = true;
  };

  private pausarReloj = () => {
    // Usamos el ID guardado en 'timer' para detener el proceso
    this.limpiarIntervalo();
    this.isRunning = false;
  };

  private reiniciarReloj = () => {
    this.time = 0; // Regresamos el estado visual a cero
    this.iniciarReloj(); // Volvemos a arrancar
  };

  private limpiarIntervalo() {
    if (this.timer) {
      window.clearInterval(this.timer);
    }
  }

  // --- LA VISTA ---
  render() {
    return (
      <div class="reloj-container">
        <h2>Tiempo transcurrido: {this.time} segundos</h2>

        <div class="controles">
          {/* Los botones llaman a nuestras funciones de control */}
          <button onClick={this.iniciarReloj} disabled={this.isRunning}>
            Continuar
          </button>

          <button onClick={this.pausarReloj} disabled={!this.isRunning}>
            Pausar
          </button>

          <button onClick={this.reiniciarReloj}>
            Reiniciar
          </button>
        </div>
      </div>
    );
  }
}
