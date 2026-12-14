import {
  addNetworkStateListener,
  getNetworkStateAsync,
  NetworkStateType,
  type NetworkState,
} from "expo-network";

export type Connection = "wifi" | "cellular" | "none";

function connectionOf(state: NetworkState): Connection {
  if (!state.isConnected || state.isInternetReachable === false) return "none";
  if (
    state.type === NetworkStateType.WIFI ||
    state.type === NetworkStateType.ETHERNET
  )
    return "wifi";
  return "cellular";
}

export async function readConnection(): Promise<Connection> {
  try {
    return connectionOf(await getNetworkStateAsync());
  } catch {
    return "none";
  }
}

export function onConnectionChange(
  listener: (connection: Connection) => void,
): () => void {
  const subscription = addNetworkStateListener((state) =>
    listener(connectionOf(state)),
  );
  return () => subscription.remove();
}
// The phone's connection for the sync engine through expo-network: Wi-Fi, mobile data or none, and a listener for when it changes.
