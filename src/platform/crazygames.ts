// HTML5 v3. Keep the optional host API out of the airport state and renderer.
type Settings={muteAudio?:boolean}
interface Game {
  loadingStart():void
  loadingStop():void
  gameplayStart():void
  gameplayStop():void
  readonly settings?:Settings
  addSettingsChangeListener?(listener:(settings:Settings)=>void):void
}
export interface SDK {
  init():Promise<void>
  readonly environment:string
  readonly game:Game
}

function loadScript(signal:AbortSignal):Promise<SDK|undefined>{
  const sdk=()=>(window as Window & {CrazyGames?:{SDK?:SDK}}).CrazyGames?.SDK
  if(sdk())return Promise.resolve(sdk())
  return new Promise(resolve=>{
    const script=document.createElement('script')
    script.src='https://sdk.crazygames.com/crazygames-sdk-v3.js'
    script.async=true
    script.onload=()=>resolve(sdk())
    script.onerror=()=>resolve(undefined)
    signal.addEventListener('abort',()=>{script.remove();resolve(undefined)},{once:true})
    document.head.append(script)
  })
}

export function createCrazyGames(load=loadScript){
  let startup:Promise<void>|undefined,game:Game|undefined
  let playable=false,playing=false,onBreak=false
  function emit(event:'loadingStart'|'loadingStop'|'gameplayStart'|'gameplayStop'){
    try{game?.[event]()}catch{game=undefined}
  }
  function sync(){
    const active=!onBreak
    if(!game||!playable||playing===active)return
    playing=active
    emit(playing?'gameplayStart':'gameplayStop')
  }
  async function connect(mute:(value:boolean)=>void){
    // A blocked CDN or missing parent handshake must never strand a player.
    const controller=new AbortController()
    let timer:ReturnType<typeof setTimeout>|undefined
    const deadline=new Promise<undefined>(resolve=>{
      timer=setTimeout(()=>{controller.abort();resolve(undefined)},3000)
    })
    async function initialize(){
      const sdk=await load(controller.signal)
      if(!sdk||controller.signal.aborted)return
      await sdk.init()
      if(controller.signal.aborted||!['local','crazygames'].includes(sdk.environment))return
      return sdk.game
    }
    try{
      game=await Promise.race([initialize(),deadline])
      if(!game)return
      emit('loadingStart')
      const apply=(settings:Settings)=>mute(settings.muteAudio===true)
      if(game.settings)apply(game.settings)
      game.addSettingsChangeListener?.(apply)
    }catch{/* Host integration is optional. Local play and preferences remain available. */}
    finally{clearTimeout(timer)}
  }
  return {
    initialize(mute:(value:boolean)=>void){return startup??=connect(mute)},
    ready(){
      if(playable)return
      playable=true
      emit('loadingStop')
      sync()
    },
    setBreak(value:boolean){onBreak=value;sync()}
  }
}
