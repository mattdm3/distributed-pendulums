export class SimulationState {
  private isStopped = false;
  private stopLock = false;
  private restartSignals: Set<number> = new Set();

  public stop(): boolean {
    if (this.isStopped) return false;
    this.isStopped = true;
    return true;
  }

  public acquireStopLock(): boolean {
    if (this.stopLock) return false;
    this.stopLock = true;
    return true;
  }

  public addRestartSignal(senderId: number, totalNodes: number): boolean {
    this.restartSignals.add(senderId);
    return this.restartSignals.size === totalNodes;
  }

  public reset() {
    this.isStopped = false;
    this.stopLock = false;
    this.restartSignals.clear();
  }

  // Add getter methods for state checks
  public isSimulationStopped(): boolean {
    return this.isStopped;
  }

  public getRestartSignalCount(): number {
    return this.restartSignals.size;
  }
}
