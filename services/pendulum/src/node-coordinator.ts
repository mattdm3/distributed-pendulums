/**
 * Manages node topology and neighbour relationships
 */
export class NodeCoordinator {
  private readonly basePort: number;
  private readonly totalNodes: number;

  constructor(basePort: number, totalNodes: number) {
    this.basePort = basePort;
    this.totalNodes = totalNodes;
  }

  /**
   * Get immediate neighbour URLs for a given node ID
   * Immediate neighbours are the nodes with IDs nodeId-1 and nodeId+1
   */
  public getImmediateNeighbours(currentNodeId: number): string[] {
    const neighbours: string[] = [];

    // Left neighbour (nodeId - 1)
    if (currentNodeId > 1) {
      const leftNeighbourPort = this.basePort + (currentNodeId - 2);
      neighbours.push(`http://localhost:${leftNeighbourPort}`);
    }

    // Right neighbour (nodeId + 1)
    if (currentNodeId < this.totalNodes) {
      const rightNeighbourPort = this.basePort + currentNodeId;
      neighbours.push(`http://localhost:${rightNeighbourPort}`);
    }

    return neighbours;
  }

  /**
   * Calculate initial pivot X position for a node
   */
  public calculateInitialPivotX(nodeId: number, pivotSpacing: number): number {
    return (nodeId - 3) * pivotSpacing;
  }
}
