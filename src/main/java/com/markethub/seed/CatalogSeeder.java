package com.markethub.seed;

import com.google.gson.Gson;
import com.google.gson.reflect.TypeToken;
import com.markethub.dao.ProductDao;
import com.markethub.dao.UserDao;
import com.markethub.jdbc.DatabaseManager;
import com.markethub.model.Product;
import com.markethub.model.User;

import java.io.InputStream;
import java.io.InputStreamReader;
import java.lang.reflect.Type;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;

/**
 * Seeds default MarketHub personas (Buyer, Seller, Admin) and catalog products
 * into the JDBC relational database when tables are empty.
 */
public final class CatalogSeeder {
    private static final Gson GSON = new Gson();
    private static final Type PRODUCT_LIST_TYPE = new TypeToken<List<Product>>() {}.getType();

    private CatalogSeeder() {}

    public static void seedIfEmpty() throws SQLException {
        UserDao userDao = new UserDao();
        ProductDao productDao = new ProductDao();

        try (Connection conn = DatabaseManager.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement("SELECT COUNT(*) AS cnt FROM users");
             ResultSet rs = ps.executeQuery()) {
            if (rs.next() && rs.getInt("cnt") == 0) {
                userDao.create(new User("user_admin_1", "Admin Moderator", "sachinrituraj791@gmail.com", "admin", "active"));
                User seller = new User("seller_audiohub", "Rajesh Audio Innovations", "rajesh@audiohub.in", "seller", "active");
                seller.setBusinessName("AudioHub Electronics");
                userDao.create(seller);
                userDao.create(new User("buyer_rahul", "Rahul Sharma", "rahul.buyer@example.com", "buyer", "active"));
            }
        }

        try (Connection conn = DatabaseManager.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement("SELECT COUNT(*) AS cnt FROM products");
             ResultSet rs = ps.executeQuery()) {
            if (rs.next() && rs.getInt("cnt") == 0) {
                try (InputStream in = CatalogSeeder.class.getResourceAsStream("/catalogProducts.json")) {
                    if (in != null) {
                        List<Product> products = GSON.fromJson(new InputStreamReader(in, StandardCharsets.UTF_8), PRODUCT_LIST_TYPE);
                        if (products != null) {
                            for (Product p : products) {
                                productDao.insert(p);
                            }
                        }
                    }
                } catch (Exception ex) {
                    System.err.println("Catalog JSON seed skipped: " + ex.getMessage());
                }
            }
        }
    }
}
