package expo.modules.finoranative

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.widget.RemoteViews
import org.json.JSONObject

object FinoraWidgets {
    private const val PREFS = "finora_widgets"
    private const val SCHEME = "sse.world.finora://widget"

    fun save(ctx: Context, json: String) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("state", json).apply()
        refreshAll(ctx)
    }

    fun state(ctx: Context): JSONObject = try {
        JSONObject(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("state", "{}") ?: "{}")
    } catch (_: Exception) {
        JSONObject()
    }

    fun pin(ctx: Context, kind: String): Boolean {
        if (Build.VERSION.SDK_INT < 26) return false
        val mgr = AppWidgetManager.getInstance(ctx)
        if (!mgr.isRequestPinAppWidgetSupported) return false
        val cls = when (kind) {
            "quick-add" -> FinoraQuickAddWidget::class.java
            "recent-tx" -> FinoraRecentWidget::class.java
            "account" -> FinoraAccountWidget::class.java
            else -> FinoraBalanceWidget::class.java
        }
        return mgr.requestPinAppWidget(ComponentName(ctx, cls), null, null)
    }

    fun deepLink(ctx: Context, action: String, reqCode: Int): PendingIntent {
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse("$SCHEME?action=$action")).apply {
            setPackage(ctx.packageName)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        }
        return PendingIntent.getActivity(
            ctx,
            reqCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    fun refreshAll(ctx: Context) {
        val mgr = AppWidgetManager.getInstance(ctx)
        FinoraBalanceWidget.updateAll(ctx, mgr)
        FinoraQuickAddWidget.updateAll(ctx, mgr)
        FinoraRecentWidget.updateAll(ctx, mgr)
        FinoraAccountWidget.updateAll(ctx, mgr)
    }
}

class FinoraBalanceWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        ids.forEach { render(context, manager, it) }
    }

    companion object {
        fun updateAll(ctx: Context, mgr: AppWidgetManager) {
            val ids = mgr.getAppWidgetIds(ComponentName(ctx, FinoraBalanceWidget::class.java))
            ids.forEach { render(ctx, mgr, it) }
        }

        private fun render(ctx: Context, mgr: AppWidgetManager, id: Int) {
            val st = FinoraWidgets.state(ctx)
            val views = RemoteViews(ctx.packageName, R.layout.finora_balance_widget)
            views.setTextViewText(R.id.tv_label, st.optString("balanceLabel", "Balance"))
            views.setTextViewText(R.id.tv_balance, st.optString("balance", "₹0.00"))
            views.setOnClickPendingIntent(R.id.widget_left, FinoraWidgets.deepLink(ctx, "open", 101))
            views.setOnClickPendingIntent(R.id.btn_add, FinoraWidgets.deepLink(ctx, "add-expense", 102))
            mgr.updateAppWidget(id, views)
        }
    }
}

class FinoraQuickAddWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        ids.forEach { render(context, manager, it) }
    }

    companion object {
        fun updateAll(ctx: Context, mgr: AppWidgetManager) {
            val ids = mgr.getAppWidgetIds(ComponentName(ctx, FinoraQuickAddWidget::class.java))
            ids.forEach { render(ctx, mgr, it) }
        }

        private fun render(ctx: Context, mgr: AppWidgetManager, id: Int) {
            val views = RemoteViews(ctx.packageName, R.layout.finora_quick_add_widget)
            views.setOnClickPendingIntent(R.id.btn_expense, FinoraWidgets.deepLink(ctx, "add-expense", 201))
            views.setOnClickPendingIntent(R.id.btn_income, FinoraWidgets.deepLink(ctx, "add-income", 202))
            mgr.updateAppWidget(id, views)
        }
    }
}

class FinoraRecentWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        ids.forEach { render(context, manager, it) }
    }

    companion object {
        fun updateAll(ctx: Context, mgr: AppWidgetManager) {
            val ids = mgr.getAppWidgetIds(ComponentName(ctx, FinoraRecentWidget::class.java))
            ids.forEach { render(ctx, mgr, it) }
        }

        private fun render(ctx: Context, mgr: AppWidgetManager, id: Int) {
            val st = FinoraWidgets.state(ctx)
            val views = RemoteViews(ctx.packageName, R.layout.finora_recent_widget)
            views.setTextViewText(R.id.tv_r1_title, st.optString("r1Title", "No transactions yet"))
            views.setTextViewText(R.id.tv_r1_amt, st.optString("r1Amt", ""))
            views.setTextViewText(R.id.tv_r2_title, st.optString("r2Title", ""))
            views.setTextViewText(R.id.tv_r2_amt, st.optString("r2Amt", ""))
            views.setOnClickPendingIntent(R.id.widget_root, FinoraWidgets.deepLink(ctx, "open", 301))
            views.setOnClickPendingIntent(R.id.btn_add, FinoraWidgets.deepLink(ctx, "add-expense", 302))
            mgr.updateAppWidget(id, views)
        }
    }
}

class FinoraAccountWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        ids.forEach { render(context, manager, it) }
    }

    companion object {
        fun updateAll(ctx: Context, mgr: AppWidgetManager) {
            val ids = mgr.getAppWidgetIds(ComponentName(ctx, FinoraAccountWidget::class.java))
            ids.forEach { render(ctx, mgr, it) }
        }

        private fun render(ctx: Context, mgr: AppWidgetManager, id: Int) {
            val st = FinoraWidgets.state(ctx)
            val views = RemoteViews(ctx.packageName, R.layout.finora_account_widget)
            views.setTextViewText(R.id.tv_acc_name, st.optString("accountName", "Main Account"))
            views.setTextViewText(R.id.tv_acc_balance, st.optString("accountBalance", "₹0.00"))
            views.setOnClickPendingIntent(R.id.widget_root, FinoraWidgets.deepLink(ctx, "accounts", 401))
            mgr.updateAppWidget(id, views)
        }
    }
}
