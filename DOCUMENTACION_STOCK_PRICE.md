# Documentación Detallada: Componente `uc-stock-price`

## 📋 Tabla de Contenidos
1. [Visión General](#visión-general)
2. [Estructura del Componente](#estructura-del-componente)
3. [Decoradores de Stencil.js](#decoradores-de-stenciljs)
4. [Flujo de Datos](#flujo-de-datos)
5. [Ciclo de Vida del Componente](#ciclo-de-vida-del-componente)
6. [Lógica Detallada](#lógica-detallada)
7. [Gestión de Estados](#gestión-de-estados)
8. [Integración con APIs](#integración-con-apis)
9. [Componente Complementario: uc-stock-finder](#componente-complementario-uc-stock-finder)
10. [Comunicación entre Componentes](#comunicación-entre-componentes)

---

## Visión General

El componente `uc-stock-price` es un **web component** construido con Stencil.js que permite a los usuarios buscar y mostrar el precio actual de acciones en tiempo real. 

**Características principales:**
- ✅ Búsqueda de precios de acciones por símbolo (ej: AAPL, GOOGL)
- ✅ Validación de entrada del usuario
- ✅ Indicador de carga (spinner)
- ✅ Manejo de errores robusto
- ✅ Comunicación con otros componentes mediante eventos personalizados
- ✅ API Integration: Finnhub

---

## Estructura del Componente

```typescript
@Component({
  tag: 'uc-stock-price',
  styleUrl: 'stock-price.css',
  shadow: true
})
export class StockPrice {
  // Propiedades y métodos
}
```

### Desglose de la configuración `@Component`:

| Propiedad | Valor | Propósito |
|-----------|--------|----------|
| `tag` | `'uc-stock-price'` | Nombre del elemento HTML personalizado. Se usa en HTML como `<uc-stock-price></uc-stock-price>` |
| `styleUrl` | `'stock-price.css'` | Ruta al archivo CSS local del componente |
| `shadow` | `true` | Activa **Shadow DOM**, aislando estilos y estructura del componente del resto de la página |

**¿Por qué `shadow: true`?** 
El Shadow DOM proporciona encapsulación, evitando que estilos externos afecten tu componente y viceversa.

---

## Decoradores de Stencil.js

### 1. **@Component**
```typescript
@Component({
  tag: 'uc-stock-price',
  styleUrl: 'stock-price.css',
  shadow: true
})
```
**Propósito:** Define metadatos del componente web.  
**Uso:** Obligatorio. Permite que Stencil compile la clase TypeScript a un web component estándar.

---

### 2. **@Element**
```typescript
@Element() el: HTMLElement;
```
**Propósito:** Proporciona acceso directo al elemento host del componente.  
**Uso:** Acceder al componente como nodo DOM. En este caso, se usa potencialmente para manipulations futuras.  
**Nota:** Raramente usado en este componente, pero está disponible.

---

### 3. **@State**
```typescript
@State() fetchedPrice: number;
@State() stockUserInput: string;
@State() stockInputValid = false;
@State() error: string;
@State() loading = false;
```

**Propósito:** Define variables de estado local del componente.  
**Características clave:**

| Estado | Tipo | Inicial | Descripción |
|--------|------|---------|-------------|
| `fetchedPrice` | `number` | `undefined` | Precio obtenido de la API |
| `stockUserInput` | `string` | `undefined` | Símbolo ingresado por el usuario |
| `stockInputValid` | `boolean` | `false` | Validación del input (¿está vacío?) |
| `error` | `string` | `undefined` | Mensaje de error si algo falla |
| `loading` | `boolean` | `false` | Indica si se está cargando datos |

**¿Por qué usar @State?**
- Cada cambio en `@State` **dispara un re-render** automático
- Stencil detecta cambios y actualiza eficientemente el DOM
- Solo el componente puede modificar su propio estado

**Ejemplo de flujo:**
```
Usuario escribe "AAPL" → stockUserInput cambia → render() se ejecuta → muestra "AAPL"
```

---

### 4. **@Prop**
```typescript
@Prop({ mutable: true, reflect: true }) stockSymbol: string;
```

**Propósito:** Define propiedades públicas del componente que pueden ser seteadas desde afuera.

| Opción | Valor | Significado |
|--------|-------|------------|
| `mutable` | `true` | El componente PUEDE modificar su propia prop (inusual, pero útil aquí) |
| `reflect` | `true` | La prop se refleja como atributo HTML (`<uc-stock-price stock-symbol="AAPL"></uc-stock-price>`) |

**Uso en HTML:**
```html
<!-- Forma 1: Como atributo -->
<uc-stock-price stock-symbol="AAPL"></uc-stock-price>

<!-- Forma 2: Como propiedad JavaScript -->
<script>
  const stockEl = document.querySelector('uc-stock-price');
  stockEl.stockSymbol = 'GOOGL';
</script>
```

---

### 5. **@Watch**
```typescript
@Watch('stockSymbol')
stockSymbolChanged(newValue: string, oldValue: string){
  if(newValue !== oldValue){
    this.stockUserInput = newValue;
    this.stockInputValid = true;
    this.fetchStockPrice(newValue);
  }
}
```

**Propósito:** Observa cambios en una prop específica y ejecuta código en respuesta.

**Flujo:**
```
1. stockSymbol cambia (desde afuera)
   ↓
2. @Watch detecta el cambio
   ↓
3. Valida: ¿Es diferente del valor anterior?
   ↓
4. Si difiere:
   - Actualiza stockUserInput
   - Marca como válido
   - Ejecuta fetchStockPrice() automáticamente
```

**Caso de uso real:**
```javascript
// Un botón en otro componente dispara esto:
document.querySelector('uc-stock-price').stockSymbol = 'MSFT';

// Automáticamente se ejecuta @Watch y busca el precio de MSFT
```

---

### 6. **@Listen**
```typescript
@Listen('ucSymbolSelected', { target: 'body'})
onStockSymbolSelected(event: CustomEvent) {
  console.log('stock symbol selected: ' + event.detail);
  if(event.detail && event.detail !== this.stockSymbol) {
    this.stockSymbol = event.detail;
  }
}
```

**Propósito:** Escucha eventos personalizados en el documento.

| Parámetro | Valor | Significado |
|-----------|-------|------------|
| Nombre evento | `'ucSymbolSelected'` | Escucha este evento personalizado |
| `target` | `'body'` | Escucha en el nivel de `<body>`, no en el componente |

**Flujo de comunicación entre componentes:**

```
Componente hijo (stock-finder) emite evento:
  ↓
document.body.dispatchEvent(new CustomEvent('ucSymbolSelected', { detail: 'AAPL' }))
  ↓
@Listen en uc-stock-price lo captura
  ↓
Actualiza this.stockSymbol
  ↓
@Watch se dispara → busca el precio
```

**¿Por qué esta comunicación?**
Permite que diferentes componentes se comuniquen sin acoplamiento directo.

---

## Flujo de Datos

```
┌─────────────────────────────────────────────────────────┐
│                    FLUJO PRINCIPAL                       │
└─────────────────────────────────────────────────────────┘

ESCENARIO 1: Usuario escribe en el input
================================
1. onUserInput(event) se ejecuta
   - Obtiene el valor del input
   - Actualiza this.stockUserInput
   - Si no está vacío → stockInputValid = true

ESCENARIO 2: Usuario presiona "Fetch"
================================
1. onFetchStockPrice(event) se ejecuta
   - event.preventDefault() evita envío de formulario
   - Actualiza this.stockSymbol
   - → @Watch se dispara
   - → Llama fetchStockPrice(newValue)

ESCENARIO 3: Recibe evento desde otro componente
================================
1. @Listen detecta 'ucSymbolSelected'
2. Si el nuevo símbolo es diferente:
   - Actualiza this.stockSymbol
   - → @Watch se dispara
   - → Llama fetchStockPrice()

ESCENARIO 4: Componente carga con prop inicial
================================
1. componentDidLoad() se ejecuta
2. Si this.stockSymbol existe:
   - Llama fetchStockPrice(this.stockSymbol) automáticamente
```

---

## Ciclo de Vida del Componente

Stencil proporciona hooks del ciclo de vida:

### `componentWillLoad()`
```typescript
componentWillLoad() {
  // Se ejecuta ANTES de que el componente renderice por primera vez
  // Ideal para: preparar datos, validaciones iniciales
}
```
**En este componente:** Vacío (no necesario actualmente)

---

### `componentDidLoad()`
```typescript
componentDidLoad(){
  if(this.stockSymbol) {
    this.stockUserInput = this.stockSymbol;
    this.stockInputValid = true;
    this.fetchStockPrice(this.stockSymbol);
  }
}
```

**Se ejecuta DESPUÉS del primer render.**

**Lógica:**
- Si la prop `stockSymbol` existe (ej: `<uc-stock-price stock-symbol="AAPL"></uc-stock-price>`)
- Sincroniza el estado: `stockUserInput = stockSymbol`
- Marca como válido
- Busca el precio automáticamente

**Timeline:**
```
@Component(tag: 'uc-stock-price') ← Componente definido
                    ↓
componentWillLoad() ← Se ejecuta ANTES de render
                    ↓
render() ← Crea el HTML
                    ↓
componentDidLoad() ← Se ejecuta DESPUÉS, DOM listo
                    ↓
Usuario interactúa → eventos → más renders
```

---

## Lógica Detallada

### Validación de Input: `onUserInput()`

```typescript
onUserInput(event: Event){
  this.stockUserInput = (event.target as HTMLInputElement).value;
  if(this.stockUserInput.trim() !== ''){
    this.stockInputValid = true;
  } else {
    this.stockInputValid = false;
  }
}
```

**Paso a paso:**
1. Obtiene el valor del campo input
2. **Si no está vacío** → `stockInputValid = true` (botón habilitado)
3. **Si está vacío** → `stockInputValid = false` (botón deshabilitado)

**HTML renderizado:**
```html
<button type="submit" disabled={!this.stockInputValid || this.loading }>Fetch</button>
```

El botón se deshabilita si:
- ❌ El input está vacío, O
- ❌ Se está cargando (`this.loading === true`)

---

### Envío del Formulario: `onFetchStockPrice()`

```typescript
onFetchStockPrice(event: Event){
  this.stockSymbol = this.stockInput.value;
  event.preventDefault();
}
```

**¿Qué sucede?**
1. Toma el valor del input
2. Lo asigna a `this.stockSymbol`
3. **@Watch se dispara automáticamente**
4. @Watch llama a `fetchStockPrice()`

---

## Gestión de Estados

### Estados durante el ciclo de una búsqueda:

```
ESTADO INICIAL
  fetchedPrice: undefined
  loading: false
  error: null
            ↓
USUARIO PRESIONA FETCH
  loading: true (muestra spinner)
            ↓
RESPUESTA OK
  loading: false
  fetchedPrice: 150.25
  error: null
  render: "Price: $150.25"
            ↓
RESPUESTA ERROR
  loading: false
  fetchedPrice: null
  error: "Invalid symbol!"
  render: muestra en rojo (clase CSS 'error')
```

---

## Integración con APIs

### Función: `fetchStockPrice(stockSymbol: string)`

```typescript
fetchStockPrice(stockSymbol: string){
  this.loading = true;  // Mostrar spinner

  fetch(
    `https://finnhub.io/api/v1/quote?symbol=${stockSymbol.trim()}&token=${FIN_API_KEY}`
  )
  .then(res => {
    if(res.status !== 200) {
      throw new Error("Invalid!!");
    }
    return res.json();
  })
  .then(parsedRes => {
    if(parsedRes.c === 0 || !parsedRes.c) {
      throw new Error("Invalid symbol!");
    }
    this.error = null;
    this.fetchedPrice = parsedRes.c;  // 'c' = current price
    this.loading = false;
  })
  .catch(err => {
    this.error = err.message;
    this.fetchedPrice = null;
    this.loading = false;
  });
}
```

**Desglose:**

#### 1. API: Finnhub
```
Endpoint: https://finnhub.io/api/v1/quote
Parámetros:
  - symbol: símbolo de la acción (AAPL, GOOGL, etc.)
  - token: clave API (guardada en FIN_API_KEY)

Respuesta exitosa:
{
  "c": 150.25,      // Current price ← ESTO ES LO QUE NECESITAMOS
  "h": 151.50,      // High price
  "l": 149.75,      // Low price
  "o": 150.00,      // Open price
  ...
}
```

#### 2. Validación en cascada

```typescript
// 1ª validación: HTTP Status
if(res.status !== 200) {
  throw new Error("Invalid!!");  // ❌ Conectividad o servidor
}

// 2ª validación: Símbolo existe
if(parsedRes.c === 0 || !parsedRes.c) {
  throw new Error("Invalid symbol!");  // ❌ Símbolo no existe o inválido
}

// ✅ Éxito
this.error = null;
this.fetchedPrice = parsedRes.c;
```

#### 3. Estados durante la llamada
```
this.loading = true  ← Muestra <uc-spinner></uc-spinner>
    ↓
respuesta recibida
    ↓
this.loading = false  ← Oculta spinner
```

---

### Estilos condicionales: `hostData()`

```typescript
hostData(){
  return {class: this.error ? 'error' : ''}
}
```

**¿Qué hace?**
Si hay un error, asigna la clase CSS `'error'` al elemento host.

**En CSS:**
```css
:host(.error) {
  background-color: #fee;
  border: 2px solid #c33;
  /* El componente entero se ve rojo */
}
```

---

## Renderizado: método `render()`

```typescript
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
```

### Lógica del renderizado:

**1. Variable auxiliar:**
```typescript
let dataContent = <p>Please enter data!</p>  // Estado por defecto
```

**2. Condiciones superpuestas:**
```
┌─────────────────────────────────────────┐
│      ¿Hay error?                        │
└─────────────────────────────────────────┘
  Sí → dataContent = <p>{this.error}</p>
  No → continúa

┌─────────────────────────────────────────┐
│  ¿Tenemos price?   (NO error)           │
└─────────────────────────────────────────┘
  Sí → dataContent = <p>Price: ${...}</p>
  No → continúa

┌─────────────────────────────────────────┐
│  ¿Se está cargando?  (override todo)    │
└─────────────────────────────────────────┘
  Sí → dataContent = <uc-spinner></uc-spinner>
  No → usa valor anterior
```

**3. Estructura HTML:**
- **Formulario:** Input + Botón
- **Div resultado:** Muestra price, error, loading o mensaje default

---

## Resumen de Decoradores Stencil.js y cuándo usar cada uno

| Decorador | Propósito | Cuándo usarlo |
|-----------|----------|--------------|
| `@Component` | Define el componente web | **Siempre en cada componente** |
| `@Element` | Acceso al nodo host | Necesitas manipular el elemento desde JS |
| `@State` | Estado local reactivo | Variables que cambian y deben hacer re-render |
| `@Prop` | Propiedades públicas | Datos que vienen de componentes padres |
| `@Watch` | Reacciona a cambios de @Prop | Lógica que ejecutar cuando cambia una prop |
| `@Listen` | Escucha eventos | Comunicación entre componentes distantes |
| `@Event` | Emite eventos (no usado aquí) | Para que otros componentes te escuchen |

---

## Caso de Uso Práctico Completo

### Escenario: Usuario busca precio de Apple

```html
<!-- HTML -->
<uc-stock-price></uc-stock-price>
```

```javascript
// Paso 1: Componente carga
// → componentWillLoad() se ejecuta (vacío)
// → render() muestra: "Please enter data!"

// Paso 2: Usuario escribe "AAPL"
// → onUserInput() actualiza stockUserInput = "AAPL"
// → stockInputValid = true
// → Botón se habilita
// → render() muestra: input con "AAPL", botón enabled

// Paso 3: Usuario presiona "Fetch"
// → onFetchStockPrice() se dispara
// → stockSymbol = "AAPL"
// → @Watch se dispara
// → fetchStockPrice("AAPL") comienza
// → loading = true
// → render() muestra: <uc-spinner></uc-spinner>

// Paso 4: API responde (1-2 segundos)
// → fetchedPrice = 150.25
// → loading = false
// → render() muestra: "Price: $150.25"

// Paso 5: Usuario presiona "Fetch" sin escribir nada
// → onUserInput() → stockInputValid = false
// → Botón permanece disabled
// → No sucede nada
```

---

## Puntos Clave para Recordar como Developer

### ✅ Mejores Prácticas Utilizadas

1. **Validación de entrada:** Botón deshabilitado si input vacío
2. **Estados claros:** Diferencia entre loading, error, éxito
3. **Manejo de errores:** Try-catch con mensajes útiles
4. **Comunicación entre componentes:** Evento personalizado `ucSymbolSelected`
5. **Encapsulación:** Shadow DOM para aislar estilos
6. **Reactividad:** @State y @Watch para actualizar automáticamente

### ⚠️ Cosas a evitar

- ❌ No modificar @State desde afuera (usa @Prop)
- ❌ No olvidar `.trim()` en entrada de usuario
- ❌ No hacer llamadas API sin validar la respuesta

### 🚀 Extensiones posibles

```typescript
// Agregar caché para no llamar API nuevamente
@State() priceCache: Map<string, number> = new Map();

// Agregar debounce para no llamar API en cada keystroke
// Agregar historial de búsquedas
// Agregar opciones de múltiples símbolos
```

---

## Mapa Mental del Componente

```
uc-stock-price
│
├── INPUT
│   ├── usuario escribe
│   └── evento externo (ucSymbolSelected)
│
├── PROCESAMIENTO
│   ├── Validación (¿vacío?)
│   ├── Fetch API Finnhub
│   └── Manejo de errores
│
├── ESTADO
│   ├── stockUserInput
│   ├── stockSymbol
│   ├── fetchedPrice
│   ├── loading
│   ├── error
│   └── stockInputValid
│
└── OUTPUT (render)
    ├── Formulario (input + botón)
    ├── Spinner (si loading)
    ├── Precio (si éxito)
    ├── Error (si falla)
    └── Mensaje default (si vacío)
```

---

---

# Componente Complementario: uc-stock-finder

## 📋 Visión General

El componente `uc-stock-finder` es un **buscador de símbolos de acciones** que trabaja en conjunto con `uc-stock-price`. Su función principal es:

- 🔍 Buscar empresas por nombre
- 📋 Mostrar una lista de resultados con símbolo y empresa
- 📤 Emitir un evento cuando el usuario selecciona un símbolo

**Características:**
- ✅ Búsqueda por nombre de empresa (ej: "Apple", "Google")
- ✅ Indicador de carga mientras busca
- ✅ Lista de resultados interactiva
- ✅ Emite evento personalizado `ucSymbolSelected`
- ✅ Integración con API Finnhub

---

## Estructura del Componente

```typescript
@Component({
  tag: 'uc-stock-finder',
  styleUrl: './stock-finder.css',
  shadow: true
})
export class StockFinder {
  // Propiedades y métodos
}
```

**Diferencias con `uc-stock-price`:**
| Aspecto | stock-price | stock-finder |
|--------|------------|---------------|
| Entrada | Símbolo (AAPL) | Nombre empresa (Apple) |
| Busca | Precio actual | Lista de símbolos |
| Emite | NO | SÍ (ucSymbolSelected) |
| Escucha | SÍ (ucSymbolSelected) | NO |

---

## Decoradores Utilizados

### 1. **@Component**
Similar a `uc-stock-price`, define el web component con tag `'uc-stock-finder'`.

---

### 2. **@State**

```typescript
@State() searchResults: {name:string, symbol:string }[] = [];
@State() loading = false;
```

| Estado | Tipo | Inicial | Descripción |
|--------|------|---------|-------------|
| `searchResults` | Array de objetos | `[]` | Lista de empresas encontradas |
| `loading` | `boolean` | `false` | Indica si está buscando |

**¿Por qué estos estados?**
- `searchResults`: Almacena la lista de búsqueda para mostrar en el render
- `loading`: Muestra/oculta el spinner durante la búsqueda

---

### 3. **@Event** ⭐ NUEVO DECORADOR

```typescript
@Event({bubbles: true, composed: true}) ucSymbolSelected : EventEmitter<string>;
```

**Propósito:** Define un evento personalizado que el componente puede emitir.

**Parámetros:**
| Parámetro | Valor | Significado |
|-----------|-------|-------------|
| `bubbles` | `true` | El evento sube en la jerarquía del DOM |
| `composed` | `true` | El evento traspasa el Shadow DOM |
| Nombre | `ucSymbolSelected` | Nombre único del evento |
| Tipo | `EventEmitter<string>` | Emite un string (el símbolo) |

**¿Qué hace `@Event`?**
Crea un `EventEmitter` que permite que otros componentes escuchen cambios.

**¿Por qué `bubbles: true` y `composed: true`?**
```
bubbles: true  → El evento sube desde el componente hasta <body>
composed: true → Traspasa el Shadow DOM (importante en web components)

Sin estas opciones, @Listen en otros componentes NO lo detectaría.
```

---

## Métodos del Componente

### 1. **onFindStocks()**

```typescript
onFindStocks(event: Event){
  this.loading = true;
  event.preventDefault();
  const stockName = this.stockNameInput.value;

  fetch(
    `https://finnhub.io/api/v1/search?q=${stockName.trim()}&exchange=US&token=${FIN_API_KEY}`
  )
  .then( res => res.json())
  .then( parsedRes => {
    this.searchResults = parsedRes['result'].map( match => {
      return { name: match['description'], symbol: match['symbol']};
    });
    this.loading = false;
  })
  .catch( err => {
    console.log(err)
    this.loading = false;
  });
}
```

**Paso a paso:**

1. **Prevenir envío de formulario:**
   ```typescript
   event.preventDefault();
   ```

2. **Mostrar spinner:**
   ```typescript
   this.loading = true;
   ```

3. **Llamar API Finnhub (endpoint de búsqueda):**
   ```
   Endpoint: https://finnhub.io/api/v1/search
   Parámetros:
     - q: query (nombre de empresa: "Apple")
     - exchange: US (solo símbolos estadounidenses)
     - token: clave API
   
   Respuesta:
   {
     "result": [
       {
         "symbol": "AAPL",
         "description": "Apple Inc",
         "displaySymbol": "AAPL",
         ...
       },
       ...
     ]
   }
   ```

4. **Transformar la respuesta:**
   ```typescript
   this.searchResults = parsedRes['result'].map( match => ({
     name: match['description'],      // "Apple Inc"
     symbol: match['symbol']          // "AAPL"
   }));
   ```

5. **Ocultar spinner:**
   ```typescript
   this.loading = false;
   ```

---

### 2. **onSelectedSymbol()** ⭐ EMITE EVENTO

```typescript
onSelectedSymbol(symbol: string){
  this.ucSymbolSelected.emit(symbol);
}
```

**¿Qué hace?**
- Recibe un símbolo (ej: "AAPL")
- Emite el evento `ucSymbolSelected` con ese símbolo
- Otros componentes que escuchen recibirán "AAPL"

**En el HTML:**
```typescript
<li key={result.symbol} onClick={this.onSelectedSymbol.bind(this, result.symbol)}>
  <strong>{result.symbol}</strong> - {result.name}
</li>
```

Cuando se hace click en "AAPL - Apple Inc":
```
1. onClick se dispara
2. Llama onSelectedSymbol("AAPL")
3. Emite evento con ucSymbolSelected.emit("AAPL")
4. Los componentes que escuchan reciben el símbolo
```

---

## Renderizado: método `render()`

```typescript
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
```

**Lógica:**

1. **Crear lista de resultados:**
   ```typescript
   {this.searchResults.map(result => (
     <li>...<li>
   ))}
   ```
   - Itera sobre cada resultado
   - Muestra símbolo y nombre de la empresa
   - Cada click emite un evento

2. **Override con spinner si está cargando:**
   ```typescript
   if(this.loading) content = <uc-spinner />;
   ```
   - Mientras busca, muestra el spinner

3. **Estructura completa:**
   - Formulario con input y botón "Find!"
   - Lista de resultados o spinner

---

## Comparativa: stock-finder vs stock-price

```
┌─────────────────────────────────────────────────────────┐
│ FLUJO SIN COMUNICACIÓN (Por separado)                   │
└─────────────────────────────────────────────────────────┘

stock-finder:
  Buscar → Mostrar lista → Usuario selecciona
  (El usuario debe copiar el símbolo)

stock-price:
  Escribir símbolo → Buscar precio
  (Información aislada)

┌─────────────────────────────────────────────────────────┐
│ FLUJO CON COMUNICACIÓN (Conectados)                     │
└─────────────────────────────────────────────────────────┘

stock-finder:
  Buscar "Apple" → Mostrar [AAPL, APPL]
                    ↓
            Usuario clickea AAPL
                    ↓
            Emite: ucSymbolSelected("AAPL")
                    ↓
            stock-price lo escucha
                    ↓

stock-price:
  @Listen detecta → stockSymbol = "AAPL"
                    ↓
                  @Watch se dispara
                    ↓
              fetchStockPrice("AAPL")
                    ↓
              Muestra: "Price: $150.25"
```

---

# Comunicación entre Componentes

## 🔄 El Ciclo Completo

### Paso 1: Usuario abre la aplicación
```html
<uc-stock-finder></uc-stock-finder>
<uc-stock-price></uc-stock-price>
```

Ambos componentes se cargan, pero no tienen relación directa.

---

### Paso 2: Usuario busca en stock-finder
```
1. Usuario escribe "Apple" en stock-finder
2. Presiona "Find!"
3. onFindStocks() se ejecuta
4. Llama a API Finnhub
5. Muestra: [AAPL - Apple Inc, APRE - Apre Inc, ...]
```

**UX en pantalla:**
```
┌─────────────────────────┐
│   uc-stock-finder       │
├─────────────────────────┤
│ [Apple] [Find!]         │
│                         │
│ ✓ AAPL - Apple Inc      │  ← Usuario puede clickear
│ ✓ APRE - Apre Inc       │
│ ✓ APAC - Apache Corp    │
└─────────────────────────┘
```

---

### Paso 3: Usuario clickea en un símbolo (EVENTO EMITIDO)

**En stock-finder:**
```typescript
// Usuario clickea: "AAPL - Apple Inc"
// onClick → onSelectedSymbol.bind(this, "AAPL")
// Ejecuta:
onSelectedSymbol("AAPL") {
  this.ucSymbolSelected.emit("AAPL");  // ← 🚀 EVENTO EMITIDO
}
```

**¿Qué sucede internamente?**
```
EventEmitter<string> emite un CustomEvent:
  new CustomEvent('ucSymbolSelected', {
    detail: 'AAPL',        // El símbolo
    bubbles: true,         // Sube en el DOM
    composed: true         // Traspasa Shadow DOM
  })
```

**El evento viaja así:**
```
Desde: <uc-stock-finder>.shadowRoot
  ↓
Hasta: document.body
  ↓
@Listen en uc-stock-price lo captura
```

---

### Paso 4: stock-price recibe el evento (@LISTEN)

**En stock-price:**
```typescript
@Listen('ucSymbolSelected', { target: 'body' })
onStockSymbolSelected(event: CustomEvent) {
  console.log('stock symbol selected: ' + event.detail);  // "AAPL"
  if(event.detail && event.detail !== this.stockSymbol) {
    this.stockSymbol = event.detail;  // stockSymbol = "AAPL"
  }
}
```

**Análisis:**
1. **@Listen detecta el evento** (porque está escuchando en `body`)
2. **event.detail contiene** "AAPL"
3. **Valida:** ¿Es diferente del anterior? Sí
4. **Asigna:** `this.stockSymbol = "AAPL"`

---

### Paso 5: @Watch se dispara (Reactividad)

**Automáticamente:**
```typescript
@Watch('stockSymbol')
stockSymbolChanged(newValue: string, oldValue: string) {
  if(newValue !== oldValue) {
    // newValue = "AAPL", oldValue = undefined
    this.stockUserInput = "AAPL";
    this.stockInputValid = true;
    this.fetchStockPrice("AAPL");  // ← 🚀 INICIA BÚSQUEDA
  }
}
```

---

### Paso 6: Búsqueda de precio (API)

```typescript
fetchStockPrice("AAPL") {
  this.loading = true;  // Mostrar spinner
  
  fetch(`https://finnhub.io/api/v1/quote?symbol=AAPL&token=...`)
  .then(...)
  .then(parsedRes => {
    this.fetchedPrice = parsedRes.c;  // 150.25
    this.loading = false;              // Ocultar spinner
  })
}
```

---

### Paso 7: Resultado Final

**UX en pantalla:**
```
┌─────────────────────────┐     ┌──────────────────────┐
│   uc-stock-finder       │     │   uc-stock-price     │
├─────────────────────────┤     ├──────────────────────┤
│ [Apple] [Find!]         │     │ [AAPL] [Fetch]       │
│                         │     │                      │
│ ✓ AAPL - Apple Inc  ← ③│────→│ Price: $150.25   ← ✅│
│ ✓ APRE - Apre Inc       │     │                      │
│ ✓ APAC - Apache Corp    │     │  (cargado automático)│
└─────────────────────────┘     └──────────────────────┘

① Usuario clickea AAPL
② Evento emitido
③ stock-price escucha y busca
✅ Muestra el precio
```

---

## Diagrama de Flujo Completo

```
┌──────────────────────────────────────────────────────────┐
│                     USUARIO                              │
└─────────────────────────┬────────────────────────────────┘
                          │
                          │ Escribe "Apple"
                          ↓
            ┌─────────────────────────┐
            │   uc-stock-finder       │ ← Componente 1
            │  (buscador)             │
            └──────────┬──────────────┘
                       │
                       │ onFindStocks()
                       ↓
            ┌─────────────────────────┐
            │  API: Finnhub /search   │
            └──────────┬──────────────┘
                       │
                       │ Retorna: [{AAPL, Apple}, ...]
                       ↓
            ┌─────────────────────────┐
            │  Mostrar lista          │
            └──────────┬──────────────┘
                       │
                       │ Usuario clickea AAPL
                       ↓
            ┌─────────────────────────┐
            │ @Event                  │
            │ onSelectedSymbol()       │
            │ emit("AAPL")            │  ← EVENTO EMITIDO
            └──────────┬──────────────┘
                       │
        ┌──────────────┘
        │ CustomEvent 'ucSymbolSelected'
        │ + detail: "AAPL"
        │ + bubbles: true
        │ + composed: true
        ↓
┌─────────────────────────────────────────┐
│   uc-stock-price                        │ ← Componente 2
│   @Listen('ucSymbolSelected')           │
│   onStockSymbolSelected(event)          │  ← EVENTO ESCUCHADO
└────────────┬────────────────────────────┘
             │
             │ this.stockSymbol = "AAPL"
             ↓
            ┌──────────────────────────┐
            │ @Watch('stockSymbol')    │
            │ stockSymbolChanged()     │  ← REACTIVIDAD
            └────────────┬─────────────┘
                         │
                         │ fetchStockPrice("AAPL")
                         ↓
            ┌──────────────────────────┐
            │ API: Finnhub /quote      │
            └────────────┬─────────────┘
                         │
                         │ Retorna: {c: 150.25, ...}
                         ↓
            ┌──────────────────────────┐
            │ this.fetchedPrice = 150.25
            └────────────┬─────────────┘
                         │
                         │ render() → Price: $150.25
                         ↓
            ┌──────────────────────────┐
            │      USUARIO VE          │
            │   Price: $150.25         │
            └──────────────────────────┘
```

---

## Código Completo del Flujo

### 1. HTML de la Aplicación

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Stock Finder + Stock Price</title>
</head>
<body>
  <!-- Buscador de símbolos -->
  <uc-stock-finder></uc-stock-finder>
  
  <!-- Mostrador de precio -->
  <uc-stock-price></uc-stock-price>

  <script type="module" src="/build/my-first-stencil-project.esm.js"></script>
</body>
</html>
```

### 2. Flujo Resumido

```
stock-finder:
  ✓ Usuario escribe
  ✓ Busca en API
  ✓ Muestra resultados
  ✓ Usuario clickea → emit("AAPL")

       ↓ CustomEvent 'ucSymbolSelected'

stock-price:
  ✓ @Listen detecta el evento
  ✓ Actualiza stockSymbol
  ✓ @Watch se dispara
  ✓ Busca precio en API
  ✓ Muestra precio
```

---

## Ventajas de Este Patrón

1. **Desacoplamiento:** Los componentes no se importan entre sí
2. **Reutilizable:** Puedes usar stock-price en otro lado sin stock-finder
3. **Escalable:** Fácil agregar más componentes que escuchen el evento
4. **Comunicación pública:** El evento es observable y documentado
5. **TypeSafe (opcional):** Puedes tipar el evento si lo deseas

---

## Conclusión

El componente `uc-stock-price` es un ejemplo excelente de:
- ✅ Componentes web modernos con Stencil.js
- ✅ Gestión de estado reactivo
- ✅ Comunicación entre componentes (Emisor + Escuchador)
- ✅ Integración con APIs externas
- ✅ Validación y manejo de errores robusto

Y `uc-stock-finder` complementa todo esto demostrando:
- ✅ Cómo emitir eventos con `@Event`
- ✅ Transformación de datos desde APIs
- ✅ Comunicación asíncrona entre web components
- ✅ Patrones de arquitectura desacoplada

Dominar estos conceptos te permitirá construir componentes escalables, mantenibles e interconectados.
