import { Component, State, h } from '@stencil/core';

@Component({
  tag: 'custom-oclock',
})
export class CustomOclock  {

  timer: number;

  @State() time: number = Date.now();

  connectedCallback(){
    this.timer = window.setInterval(() => {
      this.time = Date.now();
    },1000);
  }

  disconnectedCallback(){
    window.clearInterval(this.timer);
  }

    render(){
      const time = new Date(this.time).toLocaleTimeString();

      return (
        <span>{ time }</span>
      )
    }
}
