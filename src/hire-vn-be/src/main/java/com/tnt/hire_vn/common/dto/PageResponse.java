package com.tnt.hire_vn.common.dto;

import org.springframework.data.domain.Page;

import java.util.List;

public record PageResponse<T>(
    List<T> data,
    int page,
    int pageSize,
    long total
) {
    public static <T> PageResponse<T> from(Page<T> page){
        return new PageResponse<>(
            page.getContent(),
            page.getNumber() + 1,
            page.getSize(),
            page.getTotalElements());
    }

    public static <T> PageResponse<T> fromList(List<T> data){
        return new PageResponse<>(
            data, 1, data.size(), data.size());
    }
}
