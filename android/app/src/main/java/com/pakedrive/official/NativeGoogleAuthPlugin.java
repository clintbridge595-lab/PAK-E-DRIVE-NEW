package com.pakedrive.official;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.content.pm.SigningInfo;
import android.net.Uri;
import android.os.Build;
import androidx.activity.result.ActivityResult;
import androidx.browser.customtabs.CustomTabsIntent;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInAccount;
import com.google.android.gms.auth.api.signin.GoogleSignInClient;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.auth.api.signin.GoogleSignInStatusCodes;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.common.api.CommonStatusCodes;
import com.google.android.gms.tasks.Task;
import java.security.MessageDigest;

@CapacitorPlugin(name = "NativeGoogleAuth")
public class NativeGoogleAuthPlugin extends Plugin {

    private GoogleSignInClient buildClient(String webClientId) {
        GoogleSignInOptions gso = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
            .requestIdToken(webClientId)
            .requestEmail()
            .build();
        return GoogleSignIn.getClient(getActivity(), gso);
    }

    private String readSigningSha1() {
        try {
            PackageManager pm = getContext().getPackageManager();
            String pkg = getContext().getPackageName();
            Signature[] signatures = null;

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                PackageInfo pkgInfo = pm.getPackageInfo(pkg, PackageManager.GET_SIGNING_CERTIFICATES);
                SigningInfo signingInfo = pkgInfo.signingInfo;
                if (signingInfo != null) {
                    signatures = signingInfo.hasMultipleSigners()
                        ? signingInfo.getApkContentsSigners()
                        : signingInfo.getSigningCertificateHistory();
                }
            } else {
                @SuppressWarnings("deprecation")
                PackageInfo pkgInfo = pm.getPackageInfo(pkg, PackageManager.GET_SIGNATURES);
                @SuppressWarnings("deprecation")
                Signature[] legacySigs = pkgInfo.signatures;
                signatures = legacySigs;
            }

            if (signatures != null && signatures.length > 0) {
                MessageDigest md = MessageDigest.getInstance("SHA-1");
                byte[] digest = md.digest(signatures[0].toByteArray());
                StringBuilder hex = new StringBuilder();
                for (int i = 0; i < digest.length; i++) {
                    if (i > 0) hex.append(':');
                    String b = Integer.toHexString(digest[i] & 0xFF).toUpperCase();
                    if (b.length() == 1) hex.append('0');
                    hex.append(b);
                }
                return hex.toString();
            }
        } catch (Exception ignored) {
            // Best-effort fingerprint read
        }
        return "";
    }

    @PluginMethod
    public void getAppSha1(PluginCall call) {
        JSObject res = new JSObject();
        res.put("sha1", readSigningSha1());
        res.put("packageName", getContext().getPackageName());
        call.resolve(res);
    }

    @PluginMethod
    public void signIn(PluginCall call) {
        String webClientId = call.getString("webClientId", "");
        if (webClientId == null || webClientId.trim().isEmpty()) {
            call.reject("Missing Firebase OAuth webClientId.", "CONFIG_ERROR");
            return;
        }

        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Android activity unavailable.", "ACTIVITY_UNAVAILABLE");
            return;
        }

        GoogleSignInClient client = buildClient(webClientId.trim());
        client.signOut().addOnCompleteListener(task -> {
            Intent signInIntent = client.getSignInIntent();
            startActivityForResult(call, signInIntent, "handleGoogleSignInResult");
        });
    }

    @ActivityCallback
    private void handleGoogleSignInResult(PluginCall call, ActivityResult result) {
        if (call == null) return;

        if (result.getResultCode() == Activity.RESULT_CANCELED && result.getData() == null) {
            call.reject("Google sign-in was cancelled.", "SIGN_IN_CANCELLED");
            return;
        }

        Task<GoogleSignInAccount> task = GoogleSignIn.getSignedInAccountFromIntent(result.getData());
        try {
            GoogleSignInAccount account = task.getResult(ApiException.class);
            String idToken = account != null ? account.getIdToken() : null;
            if (idToken == null || idToken.trim().isEmpty()) {
                JSObject errData = new JSObject();
                errData.put("sha1", readSigningSha1());
                errData.put("packageName", getContext().getPackageName());
                call.reject("No Google ID token returned. Please verify SHA-1 configuration.", "MISSING_ID_TOKEN", errData);
                return;
            }

            JSObject res = new JSObject();
            res.put("idToken", idToken);
            res.put("email", account.getEmail() != null ? account.getEmail() : "");
            res.put("displayName", account.getDisplayName() != null ? account.getDisplayName() : "");
            res.put("photoUrl", account.getPhotoUrl() != null ? account.getPhotoUrl().toString() : "");
            call.resolve(res);
        } catch (ApiException e) {
            int code = e.getStatusCode();
            if (code == GoogleSignInStatusCodes.SIGN_IN_CANCELLED || code == CommonStatusCodes.CANCELED) {
                call.reject("Google sign-in was cancelled.", "SIGN_IN_CANCELLED");
                return;
            }

            String sha1 = readSigningSha1();
            JSObject errData = new JSObject();
            errData.put("statusCode", code);
            errData.put("sha1", sha1);
            errData.put("packageName", getContext().getPackageName());

            if (code == CommonStatusCodes.DEVELOPER_ERROR) {
                String msg = "DEVELOPER_ERROR|" + getContext().getPackageName() + "|" + sha1;
                call.reject(msg, "DEVELOPER_ERROR", errData);
            } else if (code == CommonStatusCodes.NETWORK_ERROR) {
                call.reject("Network error during Google Sign-In. Please check your internet connection.", "NETWORK_ERROR", errData);
            } else {
                call.reject("Google Sign-In failed (code " + code + ").", "PLAY_SERVICES_" + code, errData);
            }
        }
    }

    @PluginMethod
    public void signOut(PluginCall call) {
        String webClientId = call.getString("webClientId", "");
        if (webClientId != null && !webClientId.trim().isEmpty()) {
            try {
                buildClient(webClientId.trim()).signOut().addOnCompleteListener(t -> call.resolve());
                return;
            } catch (Exception ignored) {
                // Fall through to resolve
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void openCustomTabAuth(PluginCall call) {
        String url = call.getString("url", "");
        if (url == null || url.trim().isEmpty()) {
            call.reject("Missing auth URL.");
            return;
        }
        String trimmedUrl = url.trim();
        Uri parsedUri = Uri.parse(trimmedUrl);
        if (!"https".equalsIgnoreCase(parsedUri.getScheme())) {
            call.reject("Only HTTPS authentication URLs are permitted.");
            return;
        }
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable.");
            return;
        }
        CustomTabsIntent customTabsIntent = new CustomTabsIntent.Builder()
            .setShowTitle(true)
            .build();
        customTabsIntent.launchUrl(activity, parsedUri);
        call.resolve();
    }
}
