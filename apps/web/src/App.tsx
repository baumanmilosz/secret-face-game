import { Game } from "./components/Game.tsx";
import { Home } from "./components/Home.tsx";
import { Lobby } from "./components/Lobby.tsx";
import { useGame } from "./net.ts";

export function App() {
  const game = useGame();
  const { room, view } = game;

  if (!room || !view) {
    return (
      <Home
        connecting={game.connecting}
        error={game.error}
        onCreate={(nickname) => game.create({ nickname })}
        onJoin={(code, nickname) => game.join(code, { nickname })}
      />
    );
  }

  if (view.phase === "lobby") {
    return <Lobby code={room.roomId} view={view} myId={game.myId} onStart={() => game.send("start")} onLeave={game.leave} />;
  }

  return (
    <Game
      key={view.seed}
      view={view}
      myId={game.myId}
      secret={game.secret}
      onAsk={(targetId, questionId) => game.send("ask", { targetId, questionId })}
      onGuess={(targetId, characterId) => game.send("guess", { targetId, characterId })}
      onRematch={() => game.send("rematch")}
      onLeave={game.leave}
    />
  );
}
