package com.cellscribe.telephony

object BandLookup {
  private val lte = listOf(
    1 to 0..599, 2 to 600..1199, 3 to 1200..1949, 4 to 1950..2399,
    5 to 2400..2649, 7 to 2750..3449, 8 to 3450..3799, 12 to 5010..5179,
    13 to 5180..5279, 14 to 5280..5379, 17 to 5730..5849, 20 to 6150..6449,
    25 to 8040..8689, 26 to 8690..9039, 28 to 9210..9659, 38 to 37750..38249,
    40 to 38650..39649, 41 to 39650..41589, 66 to 66436..67335, 71 to 68586..68935,
  )

  private val nr = listOf(
    78 to 620000..653333, 77 to 620000..680000, 79 to 693334..733333,
    41 to 499200..537999, 1 to 422000..434000, 3 to 361000..376000,
    28 to 151600..160600, 5 to 173800..178800, 8 to 185000..192000,
  )

  const val UNKNOWN = "unknown"

  fun lte(bands: IntArray?, earfcn: Int?): String {
    bands?.firstOrNull()?.let { return "B$it" }
    val band = earfcn?.let { value -> lte.firstOrNull { value in it.second }?.first }
    return band?.let { "B$it" } ?: UNKNOWN
  }

  fun nr(bands: IntArray?, arfcn: Int?): String {
    bands?.firstOrNull()?.let { return "n$it" }
    val band = arfcn?.let { value -> nr.firstOrNull { value in it.second }?.first }
    return band?.let { "n$it" } ?: UNKNOWN
  }
}
// The band of a cell: the bands the phone reports, else the band from its downlink channel number.
