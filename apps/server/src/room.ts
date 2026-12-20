import { Room, type Client } from "@colyseus/core";
import { Game, MAX_PLAYERS, STEP } from "@elemental-forge/shared";
export class ForgeRoom extends Room {
  maxClients = MAX_PLAYERS;
  maxMessagesPerSecond = 35;
  private game = new Game();
  onCreate() {
    this.onMessage("action", (client, data) =>
      this.game.command(client.sessionId, data),
    );
    let frame = 0;
    this.setSimulationInterval(() => {
      this.game.tick();
      if (++frame % 2 === 0) {
        this.broadcast("world", this.game.world);
        if (this.game.flashes.length)
          this.broadcast("fx", this.game.flashes.splice(0));
      }
    }, STEP);
  }
  onJoin(client: Client, options?: { name?: unknown }) {
    this.game.add(client.sessionId, options?.name);
  }
  onDrop(client: Client) {
    this.game.inputs.delete(client.sessionId);
    this.allowReconnection(client, 10).catch(() =>
      this.game.remove(client.sessionId),
    );
  }
  onLeave(client: Client) {
    this.game.remove(client.sessionId);
  }
}
