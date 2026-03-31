# � Conceptos Prácticos de Stencil.js - Este Proyecto

## Guía Rápida: Cuándo Usar Cada Concepto

---

# 1️⃣ @Watch - Ejecutar Lógica Cuando Una Prop Cambia

## ¿Qué es?
Observador que se ejecuta automáticamente cuando una `@Prop` cambia.

## ¿Cuándo usarlo?
- ✅ Una prop externa cambió y necesitas reaccionar
- ✅ Necesitas sincronizar otras propiedades cuando algo cambia
- ✅ Necesitas hacer una llamada API cuando una prop cambia

## En este proyecto - stock-price

```typescript
@Prop({ mutable: true, reflect: true }) stockSymbol: string;

@Watch('stockSymbol')
stockSymbolChanged(newValue: string, oldValue: string) {
  if(newValue !== oldValue) {
    this.stockUserInput = newValue;      // Sincroniza estado
    this.stockInputValid = true;         // Valida
    this.fetchStockPrice(newValue);      // Llamada API
  }
}
```

**¿Por qué se usa aquí?**
- El símbolo viene desde otro componente (event)
- Cuando llega el símbolo, automáticamente buscamos el precio
- No necesitas un click adicional del usuario

## Casos similares en otros proyectos
```typescript
// Cuando una categoría cambia, recargar los productos
@Watch('selectedCategory')
categoryChanged(newValue) {
  this.loadProducts(newValue);
}

// Cuando un usuario inicia sesión, cargar su perfil
@Watch('userId')
userChanged(newValue) {
  this.loadUserProfile(newValue);
}

// Cuando la cantidad cambia, recalcular total
@Watch('quantity')
quantityChanged(newValue) {
  this.total = newValue * this.price;
}
```

## ⚠️ Importante - Objetos y Arrays

```typescript
// ❌ ESTO NO FUNCIONA (mutación)
this.searchResults.push(newResult);
@Watch NO se dispara

// ✅ ESTO SÍ FUNCIONA (nueva referencia)
this.searchResults = [...this.searchResults, newResult];
@Watch SE DISPARA
```

---

# 2️⃣ @Event - Emitir Eventos Desde Un Componente

## ¿Qué es?
Define un evento personalizado que el componente puede emitir para comunicarse con otros componentes.

## ¿Cuándo usarlo?
- ✅ Un componente hace algo que otros componentes necesitan saber
- ✅ Necesitas comunicar componentes que están alejados en el árbol
- ✅ NO quieres acoplamiento directo entre componentes

## En este proyecto - stock-finder

```typescript
@Event({bubbles: true, composed: true}) 
ucSymbolSelected : EventEmitter<string>;

onSelectedSymbol(symbol: string) {
  this.ucSymbolSelected.emit(symbol);  // Emitir el evento
}
```

**¿Por qué se usa aquí?**
- stock-finder encuentra símbolos
- Necesita avisar ao stock-price sin dependencia directa
- Los dos componentes no se conocen entre sí

## Configuración necesaria

| Propiedad | Valor | Razón |
|-----------|-------|-------|
| `bubbles` | `true` | El evento viaja hacia arriba en el DOM |
| `composed` | `true` | Traspasa el Shadow DOM para alcanzar otros componentes |

## Casos similares en otros proyectos

```typescript
// Componente de carrito emitiendo item agregado
@Event() itemAdded: EventEmitter<{id: number, qty: number}>;
addToCart(itemId) {
  this.itemAdded.emit({id: itemId, qty: 1});
}

// Componente de modal cerrado
@Event() modalClosed: EventEmitter<boolean>;
closeModal() {
  this.modalClosed.emit(true);
}

// Componente de filtro con cambios
@Event() filterChanged: EventEmitter<FilterOptions>;
applyFilter(filters) {
  this.filterChanged.emit(filters);
}
```

---

# 3️⃣ @Listen - Escuchar Eventos de Otros Componentes

## ¿Qué es?
Observador de eventos personalizados emitidos por otros componentes.

## ¿Cuándo usarlo?
- ✅ Necesitas reaccionar a eventos de otros componentes
- ✅ Quieres recibir datos de componentes hermanos
- ✅ NO tienes relación directa (padre-hijo)

## En este proyecto - stock-price

```typescript
@Listen('ucSymbolSelected', { target: 'body' })
onStockSymbolSelected(event: CustomEvent) {
  if(event.detail && event.detail !== this.stockSymbol) {
    this.stockSymbol = event.detail;
  }
}
```

**¿Por qué se usa aquí?**
- stock-price escucha a stock-finder (sin importar dónde esté)
- Cuando recibe un símbolo, actualiza su prop
- Esto desencadena automáticamente @Watch para buscar precio

## Casos similares en otros proyectos

```typescript
// Carrito para escuchar items agregados desde otros componentes
@Listen('itemAdded', { target: 'body' })
onItemAdded(event: CustomEvent) {
  this.cartItems.push(event.detail);
  this.updateTotal();
}

// Dashboard escuchando cambios de filtro
@Listen('filterChanged', { target: 'body' })
onFilterChanged(event: CustomEvent) {
  this.applyFilters(event.detail);
}
```

---

# 4️⃣ Ciclo de Vida - Cuándo Se Ejecuta Cada Fase

## Orden de Ejecución

| Fase | Cuándo | Uso |
|------|--------|-----|
| **componentWillLoad()** | ANTES del primer render | Inicializar datos previos |
| **render()** | Al cargar Y cada vez que cambia @State/@Prop | Generar HTML |
| **componentDidLoad()** | DESPUÉS del primer render, UNA SOLA VEZ | Acceder DOM, hacer fetch inicial |
| **Eventos usuario** | Cuando usuario interactúa | Actualizar estado |
| **render() nuevamente** | Automático después de cambios | Actualizar pantalla |

## En este proyecto

### stock-price

```typescript
componentWillLoad() {
  // NO se usa aquí (vacío)
  // Pero podrías inicializar: this.loading = false;
}

componentDidLoad() {
  // ✅ SE USA
  if(this.stockSymbol) {
    this.stockUserInput = this.stockSymbol;
    this.stockInputValid = true;
    this.fetchStockPrice(this.stockSymbol);  // Primera búsqueda
  }
}
```

**¿Por qué aquí y no en render()?**
- En render() el DOM aún no existe
- En componentDidLoad() ya tienes acceso a HTMLInputElement
- Ya puedes hacer llamadas API sin re-ejecutar infinito

### stock-finder

```typescript
// NO usa ciclo de vida explícito
// Solo usos eventos del usuario: onFindStocks()
```

## Casos similares en otros proyectos

```typescript
// Componente de lista que carga items al iniciar
componentDidLoad() {
  this.fetchItems();  // Obtener datos iniciales
}

// Componente que usa localStorage
componentDidLoad() {
  const saved = localStorage.getItem('userPrefs');
  if(saved) this.preferences = JSON.parse(saved);
}

// Componente que se suscribe a eventos del sistema
componentDidLoad() {
  window.addEventListener('online', this.onOnline);
}

componentWillUnload() {
  window.removeEventListener('online', this.onOnline);
}
```

---

# 5️⃣ .bind(this) y Event Handlers

## ¿Qué es?
Fija el contexto `this` a la instancia del componente en eventos.

## ¿Cuándo usarlo?
- ✅ SIEMPRE en eventos como onClick, onInput, onSubmit
- ✅ Si necesitas acceder a propiedades del componente dentro del handler
- ✅ En JSX, cuando pasas métodos directamente a eventos

## En este proyecto

### stock-price

```typescript
render() {
  return [
    <form onSubmit={this.onFetchStockPrice.bind(this)}>
    //                                          ↑
    //                    .bind(this) es OBLIGATORIO
    
      <input onInput={this.onUserInput.bind(this)} />
      //                                  ↑
      //                    .bind(this) es OBLIGATORIO
      
      <button type="submit">Fetch</button>
    </form>,
    <div>{dataContent}</div>
  ]
}

onUserInput(event: Event) {
  // 'this' apunta al componente ✅
  this.stockUserInput = (event.target as HTMLInputElement).value;
  this.stockInputValid = value.trim() !== '';
}

onFetchStockPrice(event: Event) {
  // 'this' apunta al componente ✅
  this.stockSymbol = this.stockInput.value;
  event.preventDefault();
}
```

### stock-finder

```typescript
render() {
  return [
    <form onSubmit={this.onFindStocks.bind(this)}>
    //                                    ↑
    
    <li onClick={this.onSelectedSymbol.bind(this, result.symbol)}>
    //                                 ↑
    //   Además de .bind(this), puedes pasar parámetros
    
    </li>
    </form>
  ];
}

onSelectedSymbol(symbol: string) {
  // 'this' apunta al componente ✅
  this.ucSymbolSelected.emit(symbol);
}
```

## Alternativa: Arrow Functions

```typescript
// En lugar de:
<input onInput={this.onUserInput.bind(this)} />

// Puedes usar arrow function (más moderno):
<input onInput={(event) => this.onUserInput(event)} />

// Ambas funcionan, pero .bind(this) es más eficiente en performance
```

## Casos similares en otros proyectos

```typescript
// Botón que ejecuta una acción
<button onClick={this.deleteItem.bind(this)}>Delete</button>

// Input con validación
<input onChange={this.validateEmail.bind(this)} />

// Select con cambio de estado
<select onchange={this.filterCategories.bind(this)}>

// Loop que necesita parámetros
{items.map(item => (
  <button onClick={this.selectItem.bind(this, item.id)}>
    {item.name}
  </button>
))}
```

---

# 6️⃣ Atributos JSX: ref, value, onInput, onSubmit

## ¿Qué es cada uno?

| Atributo | Usa | Propósito |
|----------|-----|----------|
| **ref** | `ref={el => this.element = el}` | Acceso directo al elemento HTML desde TypeScript |
| **value** | `value={this.state}` | Vincula el estado al valor visible del input |
| **onInput** | `onInput={this.handler}` | Se ejecuta cada vez que el usuario tipea |
| **onSubmit** | `onSubmit={this.handler}` | Se ejecuta al presionar ENTER o click en botón submit |

## En este proyecto

### stock-price

```typescript
render() {
  return (
    <form onSubmit={this.onFetchStockPrice.bind(this)}>
    //    ↑ Se ejecuta al hacer submit
    
      <input
        ref={el => this.stockInput = el}
        //   ↑ Acceso a elemento: this.stockInput.value
        
        value={this.stockUserInput}
        //    ↑ Vincula el estado al input
        
        onInput={this.onUserInput.bind(this)}
        //      ↑ Se ejecuta en cada keystroke
      />
      
      <button type="submit">Fetch</button>
    </form>
  );
}
```

### Por qué cada uno

| Atributo | Por qué | Alternativa |
|----------|---------|------------|
| **ref** | Necesitamos obtener el valor antes de submit | Podrías usar value directamente |
| **value** | Sincronizar estado con pantalla (React) | - |
| **onInput** | Validar mientras el usuario tipea | onChange también funciona |
| **onSubmit** | Prevenir envío y ejecutar fetch | Botón con onClick |

### stock-finder

```typescript
render() {
  return [
    <form onSubmit={this.onFindStocks.bind(this)}>
      <input ref={el => this.stockNameInput = el} />
      <button type="submit">Find!</button>
    </form>,
    
    <ul>
      {this.searchResults.map(result => (
        <li onClick={this.onSelectedSymbol.bind(this, result.symbol)}>
        //  ↑ Click handler con parámetro
          {result.symbol} - {result.name}
        </li>
      ))}
    </ul>
  ];
}
```

## Flujo Completo: Usuario Busca Precio

```
1. Usuario escribe "AAPL"
   ↓
   onInput se ejecuta
   ↓
   this.stockUserInput = "AAPL"
   ↓
   value = "AAPL" actualiza pantalla
   ↓
   
2. Usuario presiona ENTER
   ↓
   onSubmit se ejecuta (form)
   ↓
   this.stockInput.value obtiene "AAPL"
   ↓
   this.stockSymbol = "AAPL"
   ↓
   @Watch se dispara
   ↓
   fetchStockPrice("AAPL")
```

## Casos similares en otros proyectos

```typescript
// Formulario de login
<form onSubmit={this.handleLogin.bind(this)}>
  <input 
    ref={el => this.usernameInput = el}
    type="email"
    onInput={this.validateEmail.bind(this)}
  />
  <button type="submit">Login</button>
</form>

// Lista con edición
{items.map(item => (
  <div onClick={this.selectItem.bind(this, item.id)}>
    {item.name}
  </div>
))}

// Cantidad en carrito
<input
  value={this.quantity}
  onInput={(e) => this.quantity = e.target.value}
/>
```

---

# 📋 Resumen Rápido: Cuándo Usar Cada Concepto

## En stock-price

| Concepto | Uso | Por qué |
|----------|-----|--------|
| @Component | Define el web component | Obligatorio |
| @Prop | Recibe stockSymbol de afuera | Comunicación con otros componentes |
| @State | stockUserInput, loading, error, etc. | State local que cambia |
| @Watch | Reacciona al cambio de stockSymbol | Buscar precio cuando llega el símbolo |
| ref | this.stockInput para obtener valor | Acceso directo al elemento |
| value | Vincula input al estado | Mostrar valor en pantalla |
| onInput | Actualizar state en cada keystroke | Validación en tiempo real |
| onSubmit | Enviar formulario | Iniciar búsqueda |
| .bind(this) | En todos los event handlers | Fijar contexto del componente |
| componentDidLoad | Buscar primer precio si existe stockSymbol | Se ejecuta una sola vez |

## En stock-finder

| Concepto | Uso | Por qué |
|----------|-----|--------|
| @Component | Define el web component | Obligatorio |
| @State | searchResults, loading | Estado local |
| @Event | Emitir ucSymbolSelected | Comunicar a otros componentes |
| ref | this.stockNameInput para obtener valor | Acceso al input |
| onSubmit | Buscar stocks en API | Iniciar búsqueda |
| onClick | onSelectedSymbol con parámetro | Emitir el símbolo seleccionado |
| .bind(this) | En todos los event handlers | Fijar contexto del componente |

---

# ✅ Checklist de Comprensión Práctica

Ahora que leíste, verifica que puedas responder:

- [ ] ¿Cuándo usarías @Watch? (cuando una prop cambia y necesitas reaccionar)
- [ ] ¿Cuándo usarías @Event? (cuando necesitas avisar a otros componentes)
- [ ] ¿Cuándo usarías @Listen? (cuando necesitas recibir avisos de otros componentes)
- [ ] ¿Cuándo usarías componentDidLoad? (para hacer una carga inicial de datos)
- [ ] ¿Siempre necesito .bind(this) en eventos? (sí, o usa arrow function)
- [ ] ¿Cuál es la diferencia entre @State y @Prop? (@State es local, @Prop viene de afuera)
- [ ] ¿Para qué sirve ref? (para acceder al elemento HTML desde TypeScript)
- [ ] ¿Qué es bubbles: true en @Event? (que el evento suba en el DOM)

---

# 🎯 Próximos Proyectos: Identifica Qué Usar

Cuando hagas un nuevo componente, pregúntate:

```
1. ¿Recibe datos desde afuera?
   SÍ → Usa @Prop

2. ¿Necesita reaccionar cuando esos datos cambian?
   SÍ → Usa @Watch

3. ¿Tiene estado interno?
   SÍ → Usa @State

4. ¿Necesita comunicarse con otros componentes?
   SÍ → Usa @Event (emisor) + @Listen (receptor)

5. ¿Necesita un formulario con validación?
   SÍ → Usa onInput, value, ref, .bind(this)

6. ¿Necesita hacer una carga inicial de datos?
   SÍ → Usa componentDidLoad()

7. ¿Necesita acceso al DOM?
   SÍ → Usa ref o componentDidLoad()
```

---

# 📚 Referencia Rápida

```typescript
// COMUNICACIÓN PADRE → HIJO
// (Padre pasa datos)
<mi-componente miProp="valor"></mi-componente>

@Prop() miProp: string;

// REACCIONAR AL CAMBIO
@Watch('miProp')
miPropChanged(newValue) {
  doSomething(newValue);
}

// ESTADO LOCAL
@State() miEstado = "inicial";

// COMUNICACIÓN HIJO → PADRE (y hermanos)
@Event() miEvento: EventEmitter<string>;

emitirEvento() {
  this.miEvento.emit("dato");
}

// ESCUCHAR EVENTO
@Listen('miEvento', { target: 'body' })
onOtroComponenteEmitio(event: CustomEvent) {
  console.log(event.detail);  // "dato"
}

// CICLO DE VIDA
componentDidLoad() {
  // Ya tengo DOM, puedo hacer fetch
}

// FORMULARIOS
<input 
  ref={el => this.input = el}
  value={this.estado}
  onInput={this.handleInput.bind(this)}
/>
```

---

Este documento está optimizado para futuros proyectos. 
**Cuando hagas un componente nuevo, consulta esta guía para identificar qué usar.** ✅

