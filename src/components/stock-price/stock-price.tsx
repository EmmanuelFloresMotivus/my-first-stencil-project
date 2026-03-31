import { Component, Element, h, Listen, Prop, State, Watch } from "@stencil/core";
import { FIN_API_KEY } from "../../global/global";



@Component({
  tag: 'uc-stock-price',
  styleUrl: 'stock-price.css',
  shadow: true
})
export class StockPrice {

  stockInput: HTMLInputElement;

  @Element() el: HTMLElement;

  @State() fetchedPrice: number;
  @State() stockUserInput: string;
  @State() stockInputValid = false;
  @State() error:string;
  @State() loading = false;

  @Prop({ mutable: true, reflect: true }) stockSymbol: string;

  @Watch('stockSymbol')
  stockSymbolChanged(newValue: string, oldValue: string){
    if(newValue !== oldValue){
      this.stockUserInput = newValue;
      this.stockInputValid = true;
      this.fetchStockPrice(newValue);
    }
  }

  onUserInput(event: Event){
    this.stockUserInput = (event.target as HTMLInputElement).value;
    if(this.stockUserInput.trim() !== ''){
      this.stockInputValid =  true;
    }else {
      this.stockInputValid =  false;
    }
  }

  onFetchStockPrice(event: Event){
    // const stockSymbol = (this.el.shadowRoot.querySelector('#stock-symbol') as HTMLInputElement).value;
    this.stockSymbol = this.stockInput.value;
    event.preventDefault();
    // this.fetchStockPrice(stockSymbol);

  }

  componentWillLoad() {

  }

  componentDidLoad(){
    if(this.stockSymbol) {
      this.stockUserInput = this.stockSymbol;
      this.stockInputValid = true;
      this.fetchStockPrice(this.stockSymbol);
    }
  }

  @Listen('ucSymbolSelected', { target: 'body'})
  onStockSymbolSelected(event: CustomEvent) {
    console.log('stock symbol selected: ' + event.detail);
    if(event.detail && event.detail !== this.stockSymbol) {
      this.stockSymbol = event.detail;
    }
  }

  fetchStockPrice(stockSymbol: string){
    this.loading=true;
    fetch(
        // `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${stockSymbol}&apikey=${AV_API_KEY}`
        `https://finnhub.io/api/v1/quote?symbol=${stockSymbol.trim()}&token=${FIN_API_KEY}`
      )
    .then( res => {

      if(res.status !== 200) {
        throw new Error("Invalid!!");
      }
      return res.json();
    })
      .then(parsedRes => {

        if(parsedRes.c === 0 || !parsedRes.c) {
          throw new Error("Invalid symbol!");
        }
        this.error=null;
        this.fetchedPrice = parsedRes.c;

        this.loading=false;
      })
      .catch( err => {
        this.error = err.message;
        this.fetchedPrice = null;
        this.loading=false;
      });
  }

  hostData(){
    return {class: this.error ? 'error' : ''}
  }

  render() {
    let dataContent = <p>Please enter data!</p>
    if(this.error){
      dataContent = <p>{this.error}</p>;
    }
    if(this.fetchedPrice) {
      dataContent = <p>Price: ${this.fetchedPrice}</p>;
    }
    if(this.loading) {
      dataContent = <uc-spinner></uc-spinner>;
    }
    return [
      <form onSubmit={this.onFetchStockPrice.bind(this)}>
        <input
          id="stock-symbol"
          ref={ el => this.stockInput = el}
          value={this.stockUserInput}
          onInput={this.onUserInput.bind(this)}
          />
        <button type="submit" disabled={!this.stockInputValid || this.loading }>Fetch</button>
      </form>,
      <div>
        { dataContent }
      </div>
    ]
  }
}
