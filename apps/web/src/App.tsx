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
        onJoin={(roomCode, nickname) => game.join(roomCode, nickname)}
      />
    );
  }

  return (
    <>
      {game.reconnecting && <div className="banner">Łączenie ponownie…</div>}
      {view.phase === "lobby" ? (
        <Lobby code={code} view={view} myId={game.myId} onStart={() => game.send({ type: "start" })} onLeave={game.leave} />
      ) : (
        <Game
          key={view.seed}
          view={view}
          myId={game.myId}
          secret={game.secret}
          onAsk={(targetId, questionId) => game.send({ type: "ask", targetId, questionId })}
          onGuess={(targetId, characterId) => game.send({ type: "guess", targetId, characterId })}
          onRematch={() => game.send({ type: "rematch" })}
          onLeave={game.leave}
        />
      )}
    </>
  );
}
