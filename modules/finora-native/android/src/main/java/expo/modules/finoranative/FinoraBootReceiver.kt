package expo.modules.finoranative

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class FinoraBootReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_MY_PACKAGE_REPLACED) {
            FinoraUpdater.onPackageReplaced(ctx)
            FinoraWidgets.refreshAll(ctx)
        }
    }
}
