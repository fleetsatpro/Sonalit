package com.sonalit.pegagent.util;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

public class PegConfigTest {

    @Test
    public void missingStoredUrlUsesCloudflareDefault() {
        assertEquals(PegConfig.DEFAULT_SERVER_URL, PegConfig.resolveServerUrl(null));
        assertEquals(PegConfig.DEFAULT_SERVER_URL, PegConfig.resolveServerUrl("   "));
    }

    @Test
    public void retiredRailwayHostMigratesToCloudflareApi() {
        assertEquals(
                PegConfig.DEFAULT_SERVER_URL,
                PegConfig.resolveServerUrl("https://sonalit-production.up.railway.app")
        );
    }

    @Test
    public void temporaryWorkerHostMigratesToCloudflareApi() {
        assertEquals(
                PegConfig.DEFAULT_SERVER_URL,
                PegConfig.resolveServerUrl("https://sonalit-api-container-staging.griffinonyari.workers.dev")
        );
    }

    @Test
    public void customerConfiguredHostIsPreserved() {
        String custom = "https://fleet.example.net/sonalit";
        assertEquals(custom, PegConfig.resolveServerUrl(custom));
    }

    @Test
    public void unrelatedHostIsPreserved() {
        String custom = "https://api.partner.example";
        assertEquals(custom, PegConfig.resolveServerUrl(custom));
    }
}
