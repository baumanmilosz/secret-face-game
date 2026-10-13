import { Game } from "./components/Game.tsx";
import { Home } from "./components/Home.tsx";
import { Lobby } from "./components/Lobby.tsx";
import { useGame } from "./net.ts";

export function App() {
  const game = useGame();
  const { code, view } = game;

  if (!code || !view) {
    return (
      <Home
        connecting={game.connecting}
        error={game.error}
        onCreate={(nickname) => game.create(nickname)}
        onSolo={(nickname) => game.create(nickname, { solo: true })}
        onJoin={(roomCode, nickname) => game.join(roomCode, nickname)}
      />
    );
  }

  return (
    <>
      {game.reconnecting && <div className="banner">Łączenie ponownie…</div>}
      {view.phase === "lobby" ? (
        <Lobby
          code={code}
          view={view}
          myId={game.myId}
          onStart={() => game.send({ type: "start" })}
          onAddBot={() => game.send({ type: "addBot" })}
          onSetTheme={(theme) => game.send({ type: "setTheme", theme })}
          onRemoveBot={(playerId) => game.send({ type: "removeBot", playerId })}
          onLeave={game.leave}
        />
      ) : (
        <Game
          key={view.seed}
          view={view}
          myId={game.myId}
          secret={game.secret}
          reactions={game.reactions}
          onReact={(emoji) => game.send({ type: "react", emoji })}
          onAsk={(targetId, questionId) => game.send({ type: "ask", targetId, questionId })}
          onGuess={(targetId, characterId) => game.send({ type: "guess", targetId, characterId })}
          onScan={(targetId, trait) => game.send({ type: "scan", targetId, trait })}
          onDouble={() => game.send({ type: "double" })}
          onBlock={(targetId) => game.send({ type: "block", targetId })}
          onRematch={() => game.send({ type: "rematch" })}
          onLeave={game.leave}
        />
      )}
    </>
  );
}
