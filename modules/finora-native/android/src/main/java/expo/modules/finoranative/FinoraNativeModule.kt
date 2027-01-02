package expo.modules.finoranative

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class FinoraNativeModule : Module() {
    private val ctx get() = appContext.reactContext ?: throw IllegalStateException("React context not available")

    override fun definition() = ModuleDefinition {
        Name("FinoraNative")

        // ---- Native Android Home Screen Widgets ----
        Function("updateWidgets") { json: String ->
            FinoraWidgets.save(ctx, json)
        }

        Function("pinWidget") { kind: String ->
            FinoraWidgets.pin(ctx, kind)
        }

        // ---- In-App Differential & Full APK Updater ----
        Function("updateInfo") {
            FinoraUpdater.installedInfo(ctx)
        }

        AsyncFunction("installedSha") {
            FinoraUpdater.installedSha(ctx)
        }

        Function("canInstallPackages") {
            FinoraUpdater.canInstall(ctx)
        }

        Function("openInstallSettings") {
            if (Build.VERSION.SDK_INT >= 26) {
                val intent = Intent(
                    Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:${ctx.packageName}")
                ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                ctx.startActivity(intent)
            }
        }

        Function("isMetered") {
            FinoraUpdater.isMetered(ctx)
        }

        AsyncFunction("prepareUpdate") { planJson: String ->
            FinoraUpdater.prepare(ctx, planJson)
        }

        Function("updateProgress") {
            FinoraUpdater.progressJson()
        }

        Function("cancelUpdate") {
            FinoraUpdater.cancel()
        }

        Function("installUpdate") {
            FinoraUpdater.install(ctx)
        }

        Function("updateResult") {
            FinoraUpdater.resultJson(ctx)
        }

        Function("clearUpdateFiles") {
            FinoraUpdater.clearFiles(ctx)
        }
    }
}
