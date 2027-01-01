package app.nhipvi.billing

import android.util.Base64
import com.google.android.play.core.integrity.IntegrityManagerFactory
import com.google.android.play.core.integrity.StandardIntegrityManager
import java.security.MessageDigest
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.Settings
import com.android.billingclient.api.*
import com.android.billingclient.api.BillingClient.BillingResponseCode
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private const val SUB = "nhipvi_premium"
private const val LIFE = "nhipvi_lifetime"
private val types = listOf(BillingClient.ProductType.SUBS, BillingClient.ProductType.INAPP)

class PlayBillingModule : Module() {
  // Cache only the boot identity, never the elapsed time. A process-local
  // fallback cannot accidentally validate an old snapshot on another boot.
  private val bootId by lazy {
    val count = runCatching {
      val resolver = requireNotNull(appContext.reactContext).contentResolver
      Settings.Global.getInt(resolver, Settings.Global.BOOT_COUNT)
    }.getOrNull()
    if (count != null && count >= 0) "boot:$count" else "process:${java.util.UUID.randomUUID()}"
  }
  private val main = Handler(Looper.getMainLooper())
  private var connection: BillingClient? = null
  private var checkout: Promise? = null
  private val waiters = mutableListOf<Pair<Promise, (BillingClient) -> Unit>>()
  private data class Plan(val id: String, val details: ProductDetails, val offer: String?,
                          val price: String, val currency: String, val micros: Long)

  private var provider: StandardIntegrityManager.StandardIntegrityTokenProvider? = null
  private var providerProject: Long? = null

  private fun attest(project: String, owner: String, product: String, token: String, p: Promise) {
    val context = appContext.reactContext ?: return fail(p)
    val number = project.toLongOrNull() ?: return fail(p)
    val input = listOf("nhipvi-v1",owner,product,token).joinToString("\n")
    val hash = Base64.encodeToString(MessageDigest.getInstance("SHA-256").digest(input.toByteArray()),
      Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)
    fun request(client: StandardIntegrityManager.StandardIntegrityTokenProvider) {
      client.request(StandardIntegrityManager.StandardIntegrityTokenRequest.builder()
        .setRequestHash(hash).build())
        .addOnSuccessListener { p.resolve(it.token()) }
        .addOnFailureListener { provider = null; fail(p) }
    }
    val current = provider
    if (current != null && providerProject == number) return request(current)
    IntegrityManagerFactory.createStandard(context)
      .prepareIntegrityToken(StandardIntegrityManager.PrepareIntegrityTokenRequest.builder()
        .setCloudProjectNumber(number).build())
      .addOnSuccessListener { providerProject = number; provider = it; request(it) }
      .addOnFailureListener { fail(p) }
  }

  override fun definition() = ModuleDefinition {
    Name("NhipViBilling")
    Function("clock") {
      mapOf("boot" to bootId, "ms" to SystemClock.elapsedRealtime().toDouble())
    }
    AsyncFunction("attest") { project: String, owner: String, product: String, token: String, p: Promise ->
      main.post { try { attest(project,owner,product,token,p) } catch (_: Exception) { fail(p) } }
      Unit
    }
    AsyncFunction("plans") { promise: Promise ->
      connect(promise) { client ->
        catalog(client, promise) { plans ->
          promise.resolve(plans.map { mapOf("id" to it.id, "price" to it.price,
            "currency" to it.currency, "micros" to it.micros.toDouble()) })
        }
      }
    }
    AsyncFunction("owned") { promise: Promise ->
      connect(promise) { client -> owned(client, promise) }
    }
    AsyncFunction("buy") { id: String, binding: String, price: String, promise: Promise ->
      connect(promise) { client ->
        catalog(client, promise) { plans ->
          val plan = plans.singleOrNull { it.id == id && it.price == price }
          val activity = appContext.currentActivity
          if (checkout != null || plan == null || activity == null || !binding.matches(Regex("[0-9a-f]{64}"))) {
            fail(promise)
          } else {
            val item = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(plan.details)
            plan.offer?.let { item.setOfferToken(it) }
            val params = BillingFlowParams.newBuilder().setObfuscatedAccountId(binding)
              .setProductDetailsParamsList(listOf(item.build())).build()
            checkout = promise
            try {
              val result = client.launchBillingFlow(activity, params)
              if (result.responseCode != BillingResponseCode.OK) finish(result, emptyList())
            } catch (_: Exception) {
              checkout = null
              fail(promise)
            }
          }
        }
      }
    }
    OnDestroy {
      main.post {
        checkout?.let { fail(it) }
        checkout = null
        connection?.endConnection()
        connection = null
        waiters.forEach { fail(it.first) }
        waiters.clear()
      }
    }
  }

  private fun fail(p: Promise) = p.reject("PLAY_ERROR","Không thể kết nối Google Play",null)
  private fun connect(p: Promise, ready: (BillingClient) -> Unit) {
    main.post {
      val context = appContext.reactContext ?: return@post fail(p)
      val client = connection ?: BillingClient.newBuilder(context)
        .setListener { result, purchases -> main.post { finish(result, purchases.orEmpty()) } }
        .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
        .enableAutoServiceReconnection().build().also { connection = it }
      if (client.isReady) return@post ready(client)
      waiters.add(p to ready)
      if (waiters.size > 1) return@post
      client.startConnection(object: BillingClientStateListener {
        override fun onBillingSetupFinished(result: BillingResult) {
          main.post {
            val queue = waiters.toList()
            waiters.clear()
            queue.forEach { (promise, action) ->
              if (result.responseCode == BillingResponseCode.OK) action(client) else fail(promise)
            }
          }
        }
        override fun onBillingServiceDisconnected() {}
      })
    }
  }

  private fun catalog(client: BillingClient, p: Promise, done: (List<Plan>) -> Unit) {
    val plans = mutableListOf<Plan>()
    fun load(i: Int) {
      if (i == types.size) return done(plans)
      val product = QueryProductDetailsParams.Product.newBuilder()
        .setProductType(types[i]).setProductId(if (i == 0) SUB else LIFE).build()
      val params = QueryProductDetailsParams.newBuilder().setProductList(listOf(product)).build()
      client.queryProductDetailsAsync(params) { result, data ->
        main.post {
          if (result.responseCode != BillingResponseCode.OK) return@post fail(p)
          for (detail in data.productDetailsList) {
            for (offer in detail.subscriptionOfferDetails.orEmpty()) {
              val period = mapOf("monthly" to "P1M","yearly" to "P1Y")[offer.basePlanId] ?: continue
              if (offer.offerId != null) continue
              val phase = offer.pricingPhases.pricingPhaseList.singleOrNull() ?: continue
              if (phase.billingPeriod == period && phase.recurrenceMode == ProductDetails.RecurrenceMode.INFINITE_RECURRING)
                plans.add(Plan(offer.basePlanId,detail,offer.offerToken,phase.formattedPrice,phase.priceCurrencyCode,phase.priceAmountMicros))
            }
            detail.oneTimePurchaseOfferDetailsList.orEmpty().firstOrNull {
              it.offerId == null && it.rentalDetails == null && it.preorderDetails == null
            }?.let {
              plans.add(Plan("lifetime",detail,it.offerToken,it.formattedPrice,it.priceCurrencyCode,it.priceAmountMicros))
            }
          }
          load(i+1)
        }
      }
    }
    load(0)
  }

  private fun owned(client: BillingClient, p: Promise) {
    val all = mutableListOf<Purchase>()
    fun load(i: Int) {
      if (i == types.size) return p.resolve(receipts(all, existing = true))
      val params = QueryPurchasesParams.newBuilder().setProductType(types[i]).build()
      client.queryPurchasesAsync(params) { result, items ->
        main.post {
          if (result.responseCode != BillingResponseCode.OK) return@post fail(p)
          all.addAll(items)
          load(i+1)
        }
      }
    }
    load(0)
  }

  private fun receipts(items: List<Purchase>, existing: Boolean = false) = items.mapNotNull { purchase ->
    val product = purchase.products.firstOrNull { it == SUB || it == LIFE } ?: return@mapNotNull null
    mapOf("product" to product, "token" to purchase.purchaseToken,
      "existing" to existing,
      "pending" to (purchase.purchaseState != Purchase.PurchaseState.PURCHASED),
      "binding" to purchase.accountIdentifiers?.obfuscatedAccountId)
  }

  private fun finish(result: BillingResult, items: List<Purchase>) {
    val p = checkout ?: return
    checkout = null
    when(result.responseCode) {
      BillingResponseCode.OK -> p.resolve(receipts(items))
      BillingResponseCode.USER_CANCELED -> p.resolve(emptyList<String>())
      BillingResponseCode.ITEM_ALREADY_OWNED -> connection?.let { owned(it,p) } ?: fail(p)
      else -> fail(p)
    }
  }
}
