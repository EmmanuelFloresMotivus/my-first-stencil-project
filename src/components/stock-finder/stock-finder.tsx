import { Component, Event, EventEmitter, h, State } from "@stencil/core";
import { FIN_API_KEY } from "../../global/global";


@Component({
  tag: 'uc-stock-finder',
  styleUrl: './stock-finder.css',
  shadow: true
})
export class StockFinder {

  stockNameInput: HTMLInputElement;

  @State() searchResults: {name:string, symbol:string }[] = [];

  @Event({bubbles: true, composed: true}) ucSymbolSelected : EventEmitter<string>;

  @State() loading = false;

  onFindStocks(event: Event){

    this.loading=true;

    event.preventDefault();

    const stockName = this.stockNameInput.value;

    fetch(
      `https://finnhub.io/api/v1/search?q=${stockName.trim()}&exchange=US&token=${FIN_API_KEY}`
    )
    .then( res => res.json())
    .then( parsedRes => {
      console.log(parsedRes['result']);
      this.searchResults = parsedRes['result'].map( match => {
        return { name: match['description'], symbol: match['symbol']};
      });

      this.loading=false;
      console.log(this.searchResults)
    })
    .catch( err => {
      console.log(err)
      this.loading=false;
    });

  }

  onSelectedSymbol(symbol: string){
    this.ucSymbolSelected.emit(symbol);
  }

  render() {
    let content = (
      <ul>
        {this.searchResults.map(result => (
          <li key={result.symbol} onClick={this.onSelectedSymbol.bind(this, result.symbol)}>
            <strong>{result.symbol}</strong> - {result.name}
          </li>
        ))}
      </ul>
    );
    if(this.loading) content = <uc-spinner />;
    return [
       <form onSubmit={this.onFindStocks.bind(this)}>
        <input id="stock-symbol" ref={ el => this.stockNameInput = el} />
        <button type="submit"> Find! </button>
      </form>,
        content
    ];
  }
}
