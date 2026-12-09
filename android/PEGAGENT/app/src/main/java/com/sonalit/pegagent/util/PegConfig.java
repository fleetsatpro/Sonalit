package com.sonalit.pegagent.util;

import android.content.Context;
import android.provider.Settings;

import java.net.URI;

public class PegConfig {

    // Keys stored in SecureStore
    private static final String KEY_SERVER_URL  = "server_url";
    private static final String KEY_ORG_ID      = "org_id";
    private static final String KEY_DEVICE_ID   = "device_id";
    private static final String KEY_AUTH_TOKEN   = "auth_token";
    private static final String KEY_WS_TOKEN    = "ws_token";
    private static final String KEY_BADGE       = "officer_badge";
    private static final String KEY_OFFICER_ID  = "officer_id";
    private static final String KEY_ENROLLED    = "enrolled";
    private static final String KEY_CMD_SECRET  = "command_signing_secret";
    private static final String KEY_CMD_CHANNEL = "command_channel";

    /** Single source of truth for the default backend (P3-3). */
    public static final String DEFAULT_SERVER_URL = "https://api.sonalit.com";
    public static final String DEFAULT_WS_URL = "wss://rt.sonalit.com/connection/websocket";

    // Telemetry interval: 30 seconds
    public static final long TELEMETRY_INTERVAL_MS = 30_000L;

    // Command poll fallback interval (WebSocket preferred): 45 seconds
    // Heartbeat rate limit is 6/min; telemetry fires every 30s, so poll at 45s stays under limit.
    public static final long CMD_POLL_INTERVAL_MS = 45_000L;

    // WebSocket reconnect: 2 seconds base, exponential backoff to 30s
    public static final long WS_RECONNECT_BASE_MS  = 2_000L;
    public static final long WS_RECONNECT_MAX_MS   = 30_000L;

    // Location: high accuracy, 10 second intervals
    public static final long LOCATION_INTERVAL_MS  = 10_000L;
    public static final long LOCATION_FASTEST_MS   = 5_000L;
    public static final float LOCATION_MIN_DISTANCE = 5.0f; // meters

    /**
     * Resolve a persisted server URL without changing customer-configured hosts.
     * Only the two retired Sonalit endpoints are migrated automatically so an
     * in-place APK update preserves the device ID, tenant, auth token and enrollment.
     */
    static String resolveServerUrl(String stored) {
        if (stored == null || stored.trim().isEmpty()) return DEFAULT_SERVER_URL;
        String value = stored.trim();
        try {
            String host = new URI(value).getHost();
            if ("sonalit-production.up.railway.app".equalsIgnoreCase(host)
                    || "sonalit-api-container-staging.griffinonyari.workers.dev".equalsIgnoreCase(host)) {
                return DEFAULT_SERVER_URL;
            }
        } catch (Exception ignored) {
            // Preserve non-standard customer values rather than silently replacing them.
        }
        return value;
    }

    public static String getServerUrl(Context ctx) {
        String stored = SecureStore.get(KEY_SERVER_URL);
        String resolved = resolveServerUrl(stored);
        if (stored != null && !resolved.equals(stored)) {
            // Persist only the endpoint migration. All enrollment credentials and
            // identity fields remain untouched.
            SecureStore.put(KEY_SERVER_URL, resolved);
        }
        return resolved;
    }

    public static String getWsUrl(Context ctx) {
        String serverUrl = getServerUrl(ctx);
        if (DEFAULT_SERVER_URL.equals(serverUrl)) return DEFAULT_WS_URL;
        String base = serverUrl.replace("https://", "wss://").replace("http://", "ws://");
        return base + "/connection/websocket";
    }

    public static String getOrgId(Context ctx) {
        String v = SecureStore.get(KEY_ORG_ID);
        return (v == null || v.isEmpty()) ? null : v;
    }

    public static String getDeviceId(Context ctx) {
        String stored = SecureStore.get(KEY_DEVICE_ID);
        if (stored != null) return stored;
        // Fallback to Android ID
        return Settings.Secure.getString(ctx.getContentResolver(), Settings.Secure.ANDROID_ID);
    }

    public static String getAuthToken(Context ctx) {
        return SecureStore.get(KEY_AUTH_TOKEN);
    }

    public static String getWsToken(Context ctx) {
        return SecureStore.get(KEY_WS_TOKEN);
    }

    public static String getOfficerBadge(Context ctx) {
        return SecureStore.get(KEY_BADGE);
    }

    public static String getOfficerId(Context ctx) {
        return SecureStore.get(KEY_OFFICER_ID);
    }

    public static String getCommandSigningSecret(Context ctx) {
        return SecureStore.get(KEY_CMD_SECRET);
    }

    public static void saveCommandSigningSecret(String secret) {
        if (secret != null && !secret.isEmpty()) SecureStore.put(KEY_CMD_SECRET, secret);
    }

    /** Server-dictated command channel, if the server sends one; else null → template. */
    public static String getCommandChannel(Context ctx) {
        return SecureStore.get(KEY_CMD_CHANNEL);
    }

    public static void saveCommandChannel(String channel) {
        if (channel != null && !channel.isEmpty()) SecureStore.put(KEY_CMD_CHANNEL, channel);
    }

    public static void saveOrgId(String orgId) {
        if (orgId != null && !orgId.isEmpty()) SecureStore.put(KEY_ORG_ID, orgId);
    }

    public static void saveOfficerId(String officerId) {
        if (officerId != null && !officerId.isEmpty()) SecureStore.put(KEY_OFFICER_ID, officerId);
    }

    public static boolean isEnrolled(Context ctx) {
        return "true".equals(SecureStore.get(KEY_ENROLLED));
    }

    public static void saveEnrollment(String serverUrl, String orgId, String deviceId,
                                       String authToken, String wsToken,
                                       String badge, String officerId) {
        SecureStore.put(KEY_SERVER_URL, serverUrl);
        SecureStore.put(KEY_ORG_ID, orgId);
        SecureStore.put(KEY_DEVICE_ID, deviceId);
        SecureStore.put(KEY_AUTH_TOKEN, authToken);
        SecureStore.put(KEY_WS_TOKEN, wsToken);
        SecureStore.put(KEY_BADGE, badge);
        SecureStore.put(KEY_OFFICER_ID, officerId);
        SecureStore.put(KEY_ENROLLED, "true");
    }

    public static void saveWsToken(String token) {
        SecureStore.put(KEY_WS_TOKEN, token);
    }

    public static void clearAll() {
        SecureStore.clearAll();
    }
}
